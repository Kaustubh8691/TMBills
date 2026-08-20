import mongoose from "mongoose";
import { OrderModel } from "../models/order.model";
import { OrderArchiveModel } from "../models/orderArchive.model";

export type ArchiveResult = {
  archivedCount: number;
  deletedCount: number;
};

const BATCH_SIZE = 500;

export async function archiveOldOrders(daysOld = 30): Promise<ArchiveResult> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - daysOld);

  let archivedCount = 0;
  let deletedCount = 0;

  while (true) {
    const session = await mongoose.startSession();
    try {
      let shouldBreak = false;

      await session.withTransaction(async () => {
        const candidates = await OrderModel.find({ created_at: { $lt: cutoff } })
          .sort({ created_at: 1 })
          .limit(BATCH_SIZE)
          .lean()
          .session(session)
          .exec();

        if (candidates.length === 0) {
          shouldBreak = true;
          return;
        }

        let deletedThisBatch = 0;

        for (const order of candidates) {
          // Delete only if the document was not mutated after we read it.
          const deleted = await OrderModel.findOneAndDelete(
            { _id: order._id, updated_at: order.updated_at },
            { session }
          ).exec();

          if (!deleted) {
            continue;
          }

          await OrderArchiveModel.updateOne(
            { original_order_id: order._id },
            {
              $setOnInsert: {
                original_order_id: deleted._id,
                store_id: deleted.store_id,
                items: deleted.items,
                total_amount: deleted.total_amount,
                status: deleted.status,
                created_at: deleted.created_at,
                updated_at: deleted.updated_at,
                archived_at: new Date(),
              },
            },
            { upsert: true, session }
          );

          archivedCount += 1;
          deletedCount += 1;
          deletedThisBatch += 1;
        }

        if (deletedThisBatch === 0) {
          shouldBreak = true;
        }
      });

      if (shouldBreak) {
        break;
      }
    } finally {
      await session.endSession();
    }
  }

  return { archivedCount, deletedCount };
}
