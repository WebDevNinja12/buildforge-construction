# Construction → Finance

Env on Construction Vercel project:
```
HAMA_FINANCE_URL=https://hama-finance-app.vercel.app
HAMA_FINANCE_KEY_ID=...
HAMA_FINANCE_SECRET=...
```

Call when a client payment is confirmed:
```ts
import { notifyConstructionPayment } from "@/lib/hama-finance";
await notifyConstructionPayment(payment.id, amount, `Construction payment ${ref}`);
```
