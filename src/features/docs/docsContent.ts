import type { DocsConfig } from './DocsExperience'

export const docsConfig: DocsConfig = {
  brandName: 'ElitePayX',
  homeLabel: 'Back to ElitePayX',
  logoAlt: 'ElitePayX',
  logoSrc: '/logo.png',
  badgeLabel: 'v1',
  introTitle: 'Merchant API documentation that helps vendors onboard cleanly.',
  introSubtitle:
    'Use this guide to issue signed requests correctly, create payment links, verify outbound webhooks, and keep vendor onboarding calm and production-ready.',
  accentTextClass: 'text-amber-400',
  accentSoftClass: 'bg-amber-500/10',
  accentBorderClass: 'border-amber-500/20',
  accentGradientClass: 'bg-gradient-to-r from-amber-500/10 to-orange-500/10',
  onboardingChecklist: [
    'Confirm the vendor account is approved before sharing live credentials.',
    'Issue separate sandbox credentials before the merchant touches live checkout or payout flows.',
    'Store the API key and signing secret only in secure backend infrastructure.',
    'Verify signature generation with one successful request before the vendor goes live.',
    'Test status refresh and webhook verification before onboarding the next merchant.',
  ],
  sections: [
    {
      id: 'getting_started',
      label: 'Getting Started',
      title: 'Start with the correct ElitePayX base URL and merchant credentials',
      subtitle: 'This is the minimum baseline before a live vendor integration.',
      body:
        'ElitePayX expects merchant API calls to be signed server-to-server. New vendor accounts stay in pending review until operations validates the onboarding details and issues credentials.',
      bullets: [
        'Use the production API base URL `https://backend.fanzonchain.com/v1` unless operations gives you a different dedicated environment.',
        'Keep the API key and signing secret in backend-only configuration.',
        'Sandbox credentials authenticate against the same API contract, but they create simulated payment and withdrawal records for onboarding tests.',
        'Use the dashboard for operational visibility, not as the source of truth for secrets.',
      ],
      endpoint: 'https://backend.fanzonchain.com/v1',
    },
    {
      id: 'environments',
      label: 'Live And Sandbox',
      title: 'Use the same ElitePayX API host with different credential pairs',
      subtitle: 'The environment split is credential-based today, not host-based.',
      body:
        'ElitePayX currently serves both live and sandbox merchant traffic from `https://backend.fanzonchain.com/v1`. The difference is which credential pair operations has issued to the merchant and whether the request should create real or simulated financial records.',
      bullets: [
        'Live mode uses the live API key and live signing secret and is intended for approved production merchants only.',
        'Sandbox mode uses a separate API key and signing secret pair issued for testing.',
        'Sandbox mode keeps the same request and webhook contract so a merchant can finish integration work without waiting on the live gateway.',
        'The handoff package to each merchant should clearly label which credentials are live and which are sandbox.',
      ],
      examples: [
        {
          label: 'Environment matrix',
          language: 'text',
          code: `Live base URL:    https://backend.fanzonchain.com/v1
Sandbox base URL: https://backend.fanzonchain.com/v1

Live API key:     epk_...
Live secret:      eps_...
Sandbox API key:  epk_...
Sandbox secret:   eps_...`,
        },
      ],
      callout:
        'If a merchant sees old docs that mention `api.fanzonchain.com/v1`, they should ignore them and use `https://backend.fanzonchain.com/v1` instead.',
    },
    {
      id: 'sandbox',
      label: 'Sandbox Mode',
      title: 'Use separate sandbox credentials for merchant testing',
      subtitle: 'Sandbox requests use the same HMAC contract, but they do not rely on the live gateway.',
      body:
        'ElitePayX supports merchant-specific sandbox credentials so vendors can validate signing, payment-link creation, status polling, and webhook handling before live cutover.',
      bullets: [
        'Sandbox and live credentials are separate key pairs. Do not reuse live credentials in test stores.',
        'Authenticate sandbox calls exactly the same way: bearer API key, request timestamp, and HMAC signature.',
        'Sandbox payments complete inside ElitePayX without the upstream provider, so webhook and redirect testing can continue even during provider instability.',
        'Set `metadata.sandbox_scenario` to `pending` when you want to test an unfinished payment state. Omit it for the default successful flow.',
      ],
      examples: [
        {
          label: 'Sandbox payment-link create',
          language: 'json',
          code: `{
  "amount": 500,
  "currency": "USD",
  "title": "Sandbox onboarding order",
  "metadata": {
    "order_id": "SBX-ORDER-1001",
    "sandbox_scenario": "pending"
  }
}`,
        },
      ],
      callout:
        'Sandbox mode is for integration validation only. It should never be used for live settlement, reconciliation, or real merchant payouts.',
    },
    {
      id: 'signing',
      label: 'Auth And Signing',
      title: 'Sign every merchant request with HMAC-SHA256',
      subtitle: 'Authentication combines your bearer API key with a timestamped signature.',
      body:
        'Send the API key as a bearer token and calculate the signature over `timestamp + "." + rawBodyString`. Empty-body requests still include the timestamp and the dot.',
      bullets: [
        'Send `Authorization: Bearer epk_...` on merchant API requests.',
        'Send `X-REQUEST-TIMESTAMP` as unix seconds.',
        'Send `X-ELITE-SIGNATURE` as the lowercase hex HMAC digest.',
        'Send `Idempotency-Key` on every POST retry path to prevent duplicate payment or payout records.',
      ],
      examples: [
        {
          label: 'Node.js',
          language: 'node',
          code: `const crypto = require('crypto')

const secret = process.env.ELITEPAYX_SIGNING_SECRET
const timestamp = Math.floor(Date.now() / 1000).toString()
const body = JSON.stringify({
  amount: 500,
  currency: 'USD',
  title: 'Premium Subscription'
})

const signature = crypto
  .createHmac('sha256', secret)
  .update(\`\${timestamp}.\${body}\`)
  .digest('hex')`,
        },
        {
          label: 'Headers',
          language: 'http',
          code: `Authorization: Bearer epk_your_api_key
X-REQUEST-TIMESTAMP: 1711996200
X-ELITE-SIGNATURE: 73e8e48c35c225f33ad3c4801e263878b637fcc2da7a75e42dda789448b16cac
Content-Type: application/json`,
        },
      ],
      callout:
        'Use the exact raw JSON string sent on the wire. Any change in key order or whitespace can break verification.',
    },
    {
      id: 'payment_links',
      label: 'Payment Links',
      title: 'Create stable payment links with clear metadata',
      subtitle: 'The link URL remains stable while payer attempts still create unique payment records.',
      body:
        'A successful create call returns the hosted payment-link URL and a unique link identifier. Each payer attempt creates its own `payment_id`, which is what you should use for settlement, reconciliation, and refunds.',
      bullets: [
        'Use `metadata` for order IDs, customer identifiers, or fulfillment hints.',
        'Use `allow_custom_amount` only when your product truly needs payer-defined amounts.',
        'Treat `payment_id` as the authoritative record for downstream operations.',
        'When using sandbox credentials, the created link stays isolated to sandbox payment attempts.',
      ],
      endpoint: 'POST /v1/payment-links',
      examples: [
        {
          label: 'cURL',
          language: 'bash',
          code: `curl -X POST https://backend.fanzonchain.com/v1/payment-links \\
  -H "Authorization: Bearer epk_your_api_key" \\
  -H "Content-Type: application/json" \\
  -H "X-REQUEST-TIMESTAMP: <unix_timestamp>" \\
  -H "X-ELITE-SIGNATURE: <calculated_signature>" \\
  -H "Idempotency-Key: order-12345" \\
  -d '{
    "amount": 500,
    "currency": "USD",
    "title": "Order #12345",
    "reusable": false,
    "metadata": {
      "order_id": "ORDER-12345",
      "success_redirect_url": "https://your-store.example/checkout/success",
      "cancel_redirect_url": "https://your-store.example/cart"
    }
  }'`,
        },
        {
          label: 'Success payload',
          language: 'json',
          code: `{
  "success": true,
  "data": {
    "payment_link": "https://elitepayx.com/pay-link/your-slug",
    "link_id": "fcaae2fe-27de-4c80-92a6-24cfd077d75c",
    "slug": "your-slug",
    "public_url": "https://elitepayx.com/pay-link/your-slug",
    "amount": 500,
    "currency": "USD",
    "title": "Premium Subscription"
  }
}`,
        },
      ],
    },
    {
      id: 'public_status',
      label: 'Public Status And Sync',
      title: 'Use unsigned payer endpoints after redirect',
      subtitle: 'These routes are intended for browsers and public checkout pages.',
      body:
        'After redirecting the payer, your frontend can fetch the current status or trigger a server-side sync without using your merchant API key and HMAC headers.',
      bullets: [
        'Use the payment status route to display the latest backend-known state.',
        'Use the payment sync route when you want the server to re-check upstream state.',
        'Sandbox status checks return simulated payment states created under sandbox credentials only.',
      ],
      endpoint: 'GET /v1/payment-links/payment-status/:paymentId',
      examples: [
        {
          label: 'Status',
          language: 'http',
          code: `GET /v1/payment-links/payment-status/:paymentId`,
        },
        {
          label: 'Sync',
          language: 'http',
          code: `POST /v1/payment-links/payment-sync/:paymentId`,
        },
      ],
    },
    {
      id: 'webhooks',
      label: 'Webhooks',
      title: 'Verify signed outbound webhooks before processing events',
      subtitle: 'ElitePayX signs outbound events sent to your backend.',
      body:
        'When your platform has a configured `webhook_url`, ElitePayX can POST signed event payloads to your backend. Point this to a merchant-controlled HTTPS endpoint that can verify signatures before processing the event payload.',
      bullets: [
        'Use `X-ELITE-TIMESTAMP`, `X-ELITE-SIGNATURE`, and `X-ELITE-PLATFORM` headers.',
        'Compare signatures in constant time.',
        'Reject stale or unsigned requests before touching downstream business logic.',
        'Use the same signing secret for sandbox webhook verification when testing with sandbox credentials.',
      ],
      examples: [
        {
          label: 'Webhook shape',
          language: 'json',
          code: `POST <your webhook_url>
Content-Type: application/json
X-ELITE-TIMESTAMP: <unix_seconds>
X-ELITE-SIGNATURE: <hex_hmac_sha256>
X-ELITE-PLATFORM: <platform_id>

{
  "event": "payment.completed",
  "data": {
    "payment_id": "...",
    "platform_id": "...",
    "creator_id": "...",
    "amount_cents": 12345,
    "currency": "USD"
  },
  "timestamp": 1710000000
}`,
        },
        {
          label: 'Verification',
          language: 'text',
          code: `hex_hmac = HMAC_SHA256(
  signing_secret,
  X-ELITE-TIMESTAMP + "." + rawBodyString
)

// Compare hex_hmac to X-ELITE-SIGNATURE using a constant-time check`,
        },
      ],
      callout:
        'Do not verify against a re-serialized JSON object unless you know it is byte-for-byte identical to the raw request body.',
    },
    {
      id: 'wordpress',
      label: 'WordPress Guide',
      title: 'Use payment links as the default WooCommerce onboarding flow',
      subtitle: 'This is the safest starting point for a hosted checkout integration.',
      body:
        'For WordPress and WooCommerce merchants, start with payment links, not direct payments. This keeps card handling and payer status flows on the hosted checkout while the store still receives signed webhook events for fulfillment and reconciliation.',
      bullets: [
        'Success URL example: `https://your-store.example/checkout/order-received/`',
        'Cancel URL example: `https://your-store.example/cart/`',
        'Webhook URL example: `https://your-store.example/wp-json/elitepay/v1/webhook`',
        'Issue sandbox credentials first, confirm one completed payment flow, then issue live credentials.',
      ],
      examples: [
        {
          label: 'WooCommerce payload',
          language: 'json',
          code: `{
  "amount": 500,
  "currency": "USD",
  "title": "Order #12345",
  "reusable": false,
  "metadata": {
    "order_id": "ORDER-12345",
    "success_redirect_url": "https://your-store.example/checkout/order-received/",
    "cancel_redirect_url": "https://your-store.example/cart/"
  }
}`,
        },
      ],
      callout:
        'The best first proof of a healthy merchant integration is: signed request succeeds, payment link is created, payer status updates correctly, and the merchant webhook receives `payment.completed`.',
    },
    {
      id: 'errors',
      label: 'Errors And Status Codes',
      title: 'Expect a structured success or error envelope',
      subtitle: 'ElitePayX should return user-safe API errors that frontend code can render predictably.',
      body:
        'Successful requests return `success: true`. Failed requests return `success: false` plus an `error` object with a stable code, a safe message, and a `request_id` for support correlation.',
      bullets: [
        '4xx errors usually indicate validation, auth, or business-rule issues the caller should fix.',
        'Provider and 5xx errors should usually be treated as retryable.',
        'Do not surface raw provider dumps, HTML error pages, or stack traces to vendors.',
      ],
      examples: [
        {
          label: 'Success envelope',
          language: 'json',
          code: `{
  "success": true,
  "data": {
    "items": []
  }
}`,
        },
        {
          label: 'Error envelope',
          language: 'json',
          code: `{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Currency must be 3-10 uppercase letters"
  },
  "request_id": "req_1774983177422"
}`,
        },
      ],
    },
    {
      id: 'onboarding',
      label: 'Vendor Onboarding',
      title: 'What to verify before onboarding a new vendor',
      subtitle: 'Use this checklist to keep integrations calm and professional.',
      body:
        'Vendor onboarding should feel predictable. Before handing off a live integration, validate the docs route, API health, auth flow, payment-link creation, payer status page, and webhook verification path against the correct ElitePayX environment.',
      bullets: [
        'Confirm the docs examples match the actual ElitePayX frontend and `https://backend.fanzonchain.com/v1` backend host.',
        'Issue both live and sandbox credentials during onboarding, with the merchant starting in sandbox first.',
        'Test one successful signed create call and one intentionally invalid call.',
        'Capture the request_id for any support case that reaches operations.',
      ],
      callout:
        'Keep internal deployment paths, server names, and raw provider diagnostics out of merchant-facing docs. Vendors only need the integration contract.',
    },
  ],
  supportText:
    'If onboarding still needs operations help, share the merchant name, request ID, target environment, affected endpoint, and whether the failure happened during auth, payment-link creation, public status refresh, webhook verification, balance lookup, or withdrawal.',
}
