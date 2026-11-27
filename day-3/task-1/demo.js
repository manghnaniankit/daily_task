const mongoose = require('mongoose');
const { Rider, Order } = require('./models');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/fooddash';

function findScanStage(stageObj) {
  if (!stageObj) return 'UNKNOWN';
  if (stageObj.stage === 'IXSCAN' || stageObj.stage === 'COLLSCAN') {
    return stageObj.stage;
  }
  if (stageObj.inputStage) return findScanStage(stageObj.inputStage);
  if (Array.isArray(stageObj.inputStages) && stageObj.inputStages.length > 0) {
    return findScanStage(stageObj.inputStages[0]);
  }
  return stageObj.stage;
}

function printExplain(label, explainResult) {
  const stats = explainResult.executionStats;
  const stage = findScanStage(stats.executionStages);
  console.log(`\n--- ${label} ---`);
  console.log({
    stage,
    keysExamined: stats.totalKeysExamined,
    docsExamined: stats.totalDocsExamined,
    nReturned: stats.nReturned
  });
}

async function main() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  // Clean old demo data and ensure indexes exist
  await Order.deleteMany({});
  await Rider.deleteMany({});
  await Rider.syncIndexes();
  await Order.syncIndexes();

  const rider = await Rider.create({
    name: 'Vikram Singh',
    phone: '9876543210',
    isAvailable: true
  });

  const statuses = ['placed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
  const sampleOrders = [];
  const now = Date.now();

  for (let i = 1; i <= 20; i++) {
    const status = statuses[i % statuses.length];
    const hasRider = status === 'out_for_delivery' || status === 'delivered';
    const createdAt = new Date(now - i * 5 * 60 * 1000);

    sampleOrders.push({
      customerName: `Customer ${i}`,
      items: [{ name: 'Veg Biryani', qty: 1, price: 220 }],
      totalAmount: 220,
      status,
      riderId: hasRider ? rider._id : null,
      etaMinutes: status === 'delivered' || status === 'cancelled' ? 0 : 25,
      etaUpdatedAt: createdAt,
      statusHistory: [{ status, at: createdAt }],
      createdAt
    });
  }

  const inserted = await Order.insertMany(sampleOrders);
  console.log(`Inserted 1 rider and ${inserted.length} orders`);

  // Query 1: Dashboard - show orders of a given status, newest first
  const q1Explain = await Order.find({ status: 'preparing' })
    .sort({ createdAt: -1 })
    .explain('executionStats');
  printExplain('Query 1: status = preparing, newest first', q1Explain);

  // Query 2: Active orders of one rider
  const q2Explain = await Order.find({
    riderId: rider._id,
    status: { $in: ['preparing', 'out_for_delivery'] }
  }).explain('executionStats');
  printExplain('Query 2: active orders for one rider', q2Explain);

  // Edge case 1: Reject ETA update if order is already delivered or cancelled
  const closedOrder = inserted.find((o) => o.status === 'delivered');
  const updated = await Order.findOneAndUpdate(
    { _id: closedOrder._id, status: { $nin: ['delivered', 'cancelled'] } },
    { $set: { etaMinutes: 15, etaUpdatedAt: new Date() } },
    { new: true, runValidators: true }
  );

  console.log('\n--- Edge Case: Update ETA on closed order ---');
  if (!updated) {
    console.log('cannot update ETA, order is closed');
  }

  // Edge case 2: Schema validation rejects bad input (etaMinutes = -5)
  console.log('\n--- Edge Case: Invalid etaMinutes (-5) ---');
  try {
    await Order.create({
      customerName: 'Bad Input User',
      items: [{ name: 'Pizza', qty: 1, price: 300 }],
      totalAmount: 300,
      etaMinutes: -5
    });
  } catch (err) {
    console.log('Validation error:', err.message);
  }

  await mongoose.disconnect();
  console.log('\nDisconnected from MongoDB');
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
