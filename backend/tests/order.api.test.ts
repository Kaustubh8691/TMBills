import mongoose from "mongoose";
import { OrderModel } from "../src/models/order.model";
import { request, app } from "./setup";

const validOrder = {
  store_id: "store1",
  items: [{ item_id: "P001", qty: 2 }],
};

const snappedBurger = {
  item_id: "P001",
  name: "Classic Burger",
  unit_price: 249,
  qty: 2,
  line_total: 498,
};

describe("POST /orders", () => {
  it("creates a valid order with catalog-priced snapshots", async () => {
    const res = await request(app)
      .post("/orders")
      .send(validOrder)
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.store_id).toBe("store1");
    expect(res.body.data.status).toBe("PLACED");
    expect(res.body.data.total_amount).toBe(498);
    expect(res.body.data.items).toEqual([snappedBurger]);
    expect(res.body.data.created_at).toBeTruthy();
    expect(res.body.data.updated_at).toBeTruthy();
  });

  it("ignores a malicious client total_amount and persists catalog total", async () => {
    const res = await request(app)
      .post("/orders")
      .send({
        store_id: "store1",
        items: [{ item_id: "P001", qty: 2 }],
        total_amount: 50,
      })
      .expect(201);

    expect(res.body.data.total_amount).toBe(498);
  });

  it("merges duplicate item_ids and snapshots prices", async () => {
    const res = await request(app)
      .post("/orders")
      .send({
        store_id: "store1",
        items: [
          { item_id: "P001", qty: 1 },
          { item_id: "P003", qty: 2 },
          { item_id: "P001", qty: 3 },
        ],
      })
      .expect(201);

    expect(res.body.data.items).toEqual([
      {
        item_id: "P001",
        name: "Classic Burger",
        unit_price: 249,
        qty: 4,
        line_total: 996,
      },
      {
        item_id: "P003",
        name: "French Fries",
        unit_price: 149,
        qty: 2,
        line_total: 298,
      },
    ]);
    expect(res.body.data.total_amount).toBe(1294);
  });

  it("rejects unknown store", async () => {
    const res = await request(app)
      .post("/orders")
      .send({ store_id: "nope", items: [{ item_id: "P001", qty: 1 }] })
      .expect(400);

    expect(res.body.errorCode).toBe("INVALID_STORE");
  });

  it("rejects unknown product", async () => {
    const res = await request(app)
      .post("/orders")
      .send({ store_id: "store1", items: [{ item_id: "itemA", qty: 1 }] })
      .expect(400);

    expect(res.body.errorCode).toBe("INVALID_PRODUCT");
  });

  it("rejects invalid order payload", async () => {
    const res = await request(app)
      .post("/orders")
      .send({ store_id: "store1", items: [] })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe("VALIDATION_ERROR");
  });

  it("rejects empty items", async () => {
    const res = await request(app)
      .post("/orders")
      .send({ store_id: "store1", items: [] })
      .expect(400);

    expect(res.body.errorCode).toBe("VALIDATION_ERROR");
  });

  it("rejects invalid quantity", async () => {
    const res = await request(app)
      .post("/orders")
      .send({
        store_id: "store1",
        items: [{ item_id: "P001", qty: 0 }],
      })
      .expect(400);

    expect(res.body.errorCode).toBe("VALIDATION_ERROR");
  });

  it("returns the same order for repeated Idempotency-Key with same body", async () => {
    const key = "idem-key-1";

    const first = await request(app)
      .post("/orders")
      .set("Idempotency-Key", key)
      .send(validOrder)
      .expect(201);

    const second = await request(app)
      .post("/orders")
      .set("Idempotency-Key", key)
      .send(validOrder)
      .expect(200);

    expect(second.body.data.id).toBe(first.body.data.id);
    expect(await OrderModel.countDocuments()).toBe(1);
  });

  it("rejects Idempotency-Key reuse with different body", async () => {
    const key = "idem-key-2";

    await request(app)
      .post("/orders")
      .set("Idempotency-Key", key)
      .send(validOrder)
      .expect(201);

    const res = await request(app)
      .post("/orders")
      .set("Idempotency-Key", key)
      .send({
        store_id: "store1",
        items: [{ item_id: "P002", qty: 1 }],
      })
      .expect(409);

    expect(res.body.errorCode).toBe("IDEMPOTENCY_KEY_CONFLICT");
  });

  it("creates only one order when the same Idempotency-Key arrives concurrently", async () => {
    const key = "idem-concurrent";

    const [first, second] = await Promise.all([
      request(app).post("/orders").set("Idempotency-Key", key).send(validOrder),
      request(app).post("/orders").set("Idempotency-Key", key).send(validOrder),
    ]);

    const statuses = [first.status, second.status].sort();
    expect(statuses[0]).toBeGreaterThanOrEqual(200);
    expect(statuses[1]).toBeLessThan(300);
    expect([200, 201]).toEqual(expect.arrayContaining(statuses));
    expect(first.body.data.id).toBe(second.body.data.id);
    expect(await OrderModel.countDocuments()).toBe(1);
  });
});

describe("GET /orders", () => {
  it("returns paginated orders for a store", async () => {
    await request(app)
      .post("/orders")
      .send({ store_id: "store1", items: [{ item_id: "P001", qty: 1 }] })
      .expect(201);
    await request(app)
      .post("/orders")
      .send({ store_id: "store1", items: [{ item_id: "P002", qty: 2 }] })
      .expect(201);
    await request(app)
      .post("/orders")
      .send({ store_id: "store2", items: [{ item_id: "P003", qty: 1 }] })
      .expect(201);

    const res = await request(app)
      .get("/orders?store_id=store1&page=1&limit=1")
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(1);
    expect(res.body.pagination).toEqual({
      page: 1,
      limit: 1,
      total: 2,
      totalPages: 2,
    });
  });
});

describe("PATCH /orders/:id/status", () => {
  it("updates PLACED -> PREPARING -> COMPLETED", async () => {
    const createRes = await request(app).post("/orders").send(validOrder).expect(201);
    const id = createRes.body.data.id;

    const preparing = await request(app)
      .patch(`/orders/${id}/status`)
      .send({ status: "PREPARING" })
      .expect(200);

    expect(preparing.body.data.status).toBe("PREPARING");

    const completed = await request(app)
      .patch(`/orders/${id}/status`)
      .send({ status: "COMPLETED" })
      .expect(200);

    expect(completed.body.data.status).toBe("COMPLETED");
  });

  it("rejects invalid status transition", async () => {
    const createRes = await request(app).post("/orders").send(validOrder).expect(201);
    const id = createRes.body.data.id;

    await request(app)
      .patch(`/orders/${id}/status`)
      .send({ status: "PREPARING" })
      .expect(200);

    await request(app)
      .patch(`/orders/${id}/status`)
      .send({ status: "COMPLETED" })
      .expect(200);

    const res = await request(app)
      .patch(`/orders/${id}/status`)
      .send({ status: "PREPARING" })
      .expect(400);

    expect(res.body.errorCode).toBe("INVALID_STATUS_TRANSITION");
  });

  it("rejects skipping PREPARING (PLACED -> COMPLETED)", async () => {
    const createRes = await request(app).post("/orders").send(validOrder).expect(201);

    const res = await request(app)
      .patch(`/orders/${createRes.body.data.id}/status`)
      .send({ status: "COMPLETED" })
      .expect(400);

    expect(res.body.errorCode).toBe("INVALID_STATUS_TRANSITION");
  });

  it("returns 404 for non-existent order", async () => {
    const id = new mongoose.Types.ObjectId().toString();

    const res = await request(app)
      .patch(`/orders/${id}/status`)
      .send({ status: "PREPARING" })
      .expect(404);

    expect(res.body.errorCode).toBe("ORDER_NOT_FOUND");
  });

  it("returns 400 for invalid ObjectId", async () => {
    const res = await request(app)
      .patch("/orders/not-an-objectid/status")
      .send({ status: "PREPARING" })
      .expect(400);

    expect(res.body.errorCode).toBe("INVALID_OBJECT_ID");
  });

  it("handles concurrent status updates safely", async () => {
    const createRes = await request(app).post("/orders").send(validOrder).expect(201);
    const id = createRes.body.data.id;

    const [first, second] = await Promise.all([
      request(app).patch(`/orders/${id}/status`).send({ status: "PREPARING" }),
      request(app).patch(`/orders/${id}/status`).send({ status: "PREPARING" }),
    ]);

    const statuses = [first.status, second.status].sort();
    expect(statuses).toEqual([200, 400]);

    const order = await OrderModel.findById(id);
    expect(order?.status).toBe("PREPARING");
  });
});
