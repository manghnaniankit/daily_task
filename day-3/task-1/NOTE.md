# Food Delivery Dashboard — Schema & Index Note

## 1. Schemas

### `Rider`
| Field | Type | Validation / Default |
|---|---|---|
| `name` | String | required |
| `phone` | String | required, unique |
| `isAvailable` | Boolean | default `true` |

### `Order`
| Field | Type | Validation / Default |
|---|---|---|
| `customerName` | String | required |
| `items` | `[{ name, qty, price }]` | at least 1 item, `qty >= 1`, `price >= 0` |
| `totalAmount` | Number | required, `min: 0` |
| `status` | String | enum (`placed`, `preparing`, `out_for_delivery`, `delivered`, `cancelled`), default `placed` |
| `riderId` | ObjectId (`ref: Rider`) | optional (`null` until assigned) |
| `etaMinutes` | Number | `min: 0`, `max: 180` |
| `etaUpdatedAt` | Date | optional |
| `statusHistory` | `[{ status, at }]` | embedded array, default `[]` |
| `createdAt` | Date | default `Date.now` |

## 2. Relationship Strategy

- **`Order -> Rider` (Referenced via `riderId`):** A rider handles many orders over time and updates independently (availability, phone). Referencing avoids duplicating rider details across every order document.
- **`items` and `statusHistory` (Embedded):** Both belong strictly to one order, stay small and bounded, and are always loaded together on the dashboard, so embedding avoids extra joins/queries.

## 3. Indexes & Trade-offs

1. **`{ status: 1, createdAt: -1 }`**
   - **Query improved:** Dashboard view showing orders of a given status, newest first (`Order.find({ status }).sort({ createdAt: -1 })`).
   - **Trade-off:** Order `status` changes multiple times during delivery, so this index must be updated on every status change. It also adds extra RAM/disk usage and slightly slower writes.
2. **`{ riderId: 1, status: 1 }`**
   - **Query improved:** Finding active orders assigned to a specific rider (`Order.find({ riderId, status: { $in: ['preparing', 'out_for_delivery'] } })`).
   - **Trade-off:** Updated whenever a rider is assigned or order status changes, adding write overhead and storage cost.

`etaMinutes` is intentionally **not** indexed because ETA values change frequently and are not used as a filter/sort key on the dashboard.

## 4. Edge Case

- **Rejecting ETA updates on closed orders:** `Order.findOneAndUpdate` filters by `{ _id, status: { $nin: ['delivered', 'cancelled'] } }`. If the order is already `delivered` or `cancelled`, the atomic update matches nothing and returns `null`, so the app reports `"cannot update ETA, order is closed"`.
- **Schema validation:** Bad values like `etaMinutes: -5` are rejected by Mongoose before saving.

## 5. Evidence (`node demo.js`)

```text
Connected to MongoDB
Inserted 1 rider and 20 orders

--- Query 1: status = preparing, newest first ---
{ stage: 'IXSCAN', keysExamined: 4, docsExamined: 4, nReturned: 4 }

--- Query 2: active orders for one rider ---
{ stage: 'IXSCAN', keysExamined: 4, docsExamined: 4, nReturned: 4 }

--- Edge Case: Update ETA on closed order ---
cannot update ETA, order is closed

--- Edge Case: Invalid etaMinutes (-5) ---
Validation error: Order validation failed: etaMinutes: Path `etaMinutes` (-5) is less than minimum allowed value (0).

Disconnected from MongoDB
```
