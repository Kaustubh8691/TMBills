import { OrderModel } from "../models/order.model";

export async function getOrdersPerDay(): Promise<
  Array<{ date: string; orderCount: number }>
> {
  // Definition: every live order counts, all statuses.
  const pipeline = [
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m-%d", date: "$created_at" },
        },
        orderCount: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 as const } },
    {
      $project: {
        _id: 0,
        date: "$_id",
        orderCount: 1,
      },
    },
  ];

  return OrderModel.aggregate(pipeline);
}

export async function getRevenuePerStore(): Promise<
  Array<{ store_id: string; revenue: number }>
> {
  // Definition: realized revenue from COMPLETED orders only.
  const pipeline = [
    {
      $match: { status: "COMPLETED" },
    },
    {
      $group: {
        _id: "$store_id",
        revenue: { $sum: "$total_amount" },
      },
    },
    { $sort: { revenue: -1 as const } },
    {
      $project: {
        _id: 0,
        store_id: "$_id",
        revenue: 1,
      },
    },
  ];

  return OrderModel.aggregate(pipeline);
}

export async function getTopItems(): Promise<
  Array<{ item_id: string; totalQty: number }>
> {
  const pipeline = [
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.item_id",
        totalQty: { $sum: "$items.qty" },
      },
    },
    { $sort: { totalQty: -1 as const } },
    { $limit: 5 },
    {
      $project: {
        _id: 0,
        item_id: "$_id",
        totalQty: 1,
      },
    },
  ];

  return OrderModel.aggregate(pipeline);
}

