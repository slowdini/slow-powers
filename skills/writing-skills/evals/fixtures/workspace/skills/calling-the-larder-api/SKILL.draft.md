---
name: calling-the-larder-api
description: Reference for the Larder inventory API (v2), covering authentication, listing and adjusting stock, pagination and error codes. Use when writing or debugging code that calls Larder.
---

# Calling the Larder API

## Overview

Larder is the team's inventory service. Weeknight and Pantry read stock levels from it and
write adjustments back when a shopping list is checked off. This skill covers API v2,
served from `https://larder.example.invalid/api/v2`. Every path below is relative to that base. v1 is
switched off.

## Background

This skill started as a page of notes after the October sync incident. For two days Pantry's
nightly sync failed for the larger kitchens and passed for the small ones, and we assumed
it was a data problem. Dana eventually noticed that the failures began at the same row
count every night. It turned out that Larder allows 60 requests per minute per token, and
the sync was sending one request per item. Small kitchens finished before the limit and
large ones did not. Nothing in the old client looked at the 429, so it was reported as a
generic failure and we spent the first day reading the wrong logs.

The first client was written against v1, where the kitchen was part of the token and
quantities were numbers. Both of those changed in v2, and most of the bugs we have had
since then come from code or habits that still assume v1. If you find an old snippet in a
repository that does not send a kitchen header, it is a v1 snippet.

We also tried, briefly, to wrap all of this in a shared client library. That stalled when
Pantry moved to Python, which is why the examples below are written out for each language
the team uses instead of pointing at one package.

## Authentication

- Send the token as `Authorization: Bearer <token>`. A token belongs to exactly one kitchen.
- Every request also needs `X-Kitchen-Id`. If it is missing or does not match the token,
  Larder answers 404, not 403, so it looks as if the item does not exist.
- Tokens last 24 hours. Refresh with `POST /auth/refresh` and the refresh token; a refresh
  token lasts 30 days.

curl:

```sh
curl -X POST "https://larder.example.invalid/api/v2/auth/refresh" \
  -H "Authorization: Bearer $LARDER_TOKEN" \
  -H "X-Kitchen-Id: $KITCHEN_ID" \
  -H "Content-Type: application/json" \
  -d '{"refresh_token":"<refresh token>"}'
```

JavaScript:

```js
const response = await fetch(
  `https://larder.example.invalid/api/v2/auth/refresh`,
  {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Kitchen-Id': kitchenId,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refresh_token: '<refresh token>' }),
  },
)
const data = await response.json()
```

Python:

```python
response = requests.request(
    "POST",
    f"https://larder.example.invalid/api/v2/auth/refresh",
    headers={
        "Authorization": f"Bearer {token}",
        "X-Kitchen-Id": kitchen_id,
    },
    json={"refresh_token":"<refresh token>"},
    timeout=10,
)
data = response.json()
```

Go:

```go
req, err := http.NewRequest("POST", "https://larder.example.invalid/api/v2/auth/refresh", bytes.NewReader(payload))
if err != nil {
	return err
}
req.Header.Set("Authorization", "Bearer "+token)
req.Header.Set("X-Kitchen-Id", kitchenID)
req.Header.Set("Content-Type", "application/json")
resp, err := client.Do(req)
```

## Listing stock

`GET /kitchens/{kitchenId}/items` returns one page of items:

```json
{
  "items": [
    {
      "id": "itm_81c2",
      "name": "Oat milk",
      "quantity": "2.500",
      "unit": "l",
      "etag": "W/\"7\""
    }
  ],
  "next_cursor": "c_9f31"
}
```

`quantity` is a decimal string, not a number. Parse it before doing arithmetic and send it
back as a string with at most three decimal places.

curl:

```sh
curl -X GET "https://larder.example.invalid/api/v2/kitchens/$KITCHEN_ID/items?limit=200" \
  -H "Authorization: Bearer $LARDER_TOKEN" \
  -H "X-Kitchen-Id: $KITCHEN_ID"
```

JavaScript:

```js
const response = await fetch(
  `https://larder.example.invalid/api/v2/kitchens/${kitchenId}/items?limit=200`,
  {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Kitchen-Id': kitchenId,
    },
  },
)
const data = await response.json()
```

Python:

```python
response = requests.request(
    "GET",
    f"https://larder.example.invalid/api/v2/kitchens/{kitchen_id}/items?limit=200",
    headers={
        "Authorization": f"Bearer {token}",
        "X-Kitchen-Id": kitchen_id,
    },
    timeout=10,
)
data = response.json()
```

Go:

```go
req, err := http.NewRequest("GET", "https://larder.example.invalid/api/v2/kitchens/"+kitchenID+"/items?limit=200", nil)
if err != nil {
	return err
}
req.Header.Set("Authorization", "Bearer "+token)
req.Header.Set("X-Kitchen-Id", kitchenID)
resp, err := client.Do(req)
```

## Adjusting stock

`PATCH /kitchens/{kitchenId}/items/{itemId}` changes one item. Send the item's current
`etag` in `If-Match`. A 409 with `LARDER-4091` means the etag is stale: someone else
changed the item. Refetch the item, recompute, and retry once. Do not loop.

curl:

```sh
curl -X PATCH "https://larder.example.invalid/api/v2/kitchens/$KITCHEN_ID/items/$ITEM_ID" \
  -H "Authorization: Bearer $LARDER_TOKEN" \
  -H "X-Kitchen-Id: $KITCHEN_ID" \
  -H "If-Match: $ETAG" \
  -H "Content-Type: application/json" \
  -d '{"quantity":"1.750","reason":"used"}'
```

JavaScript:

```js
const response = await fetch(
  `https://larder.example.invalid/api/v2/kitchens/${kitchenId}/items/${itemId}`,
  {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Kitchen-Id': kitchenId,
      'If-Match': etag,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ quantity: '1.750', reason: 'used' }),
  },
)
const data = await response.json()
```

Python:

```python
response = requests.request(
    "PATCH",
    f"https://larder.example.invalid/api/v2/kitchens/{kitchen_id}/items/{item_id}",
    headers={
        "Authorization": f"Bearer {token}",
        "X-Kitchen-Id": kitchen_id,
        "If-Match": etag,
    },
    json={"quantity":"1.750","reason":"used"},
    timeout=10,
)
data = response.json()
```

Go:

```go
req, err := http.NewRequest("PATCH", "https://larder.example.invalid/api/v2/kitchens/"+kitchenID+"/items/"+itemID, bytes.NewReader(payload))
if err != nil {
	return err
}
req.Header.Set("Authorization", "Bearer "+token)
req.Header.Set("X-Kitchen-Id", kitchenID)
req.Header.Set("If-Match", etag)
req.Header.Set("Content-Type", "application/json")
resp, err := client.Do(req)
```

## Bulk adjustments

`POST /kitchens/{kitchenId}/adjustments` applies up to 100 adjustments in one request.
It answers 207 when some rows fail; each row in the response carries its own `status`
and error code, so check every row instead of the HTTP status.

curl:

```sh
curl -X POST "https://larder.example.invalid/api/v2/kitchens/$KITCHEN_ID/adjustments" \
  -H "Authorization: Bearer $LARDER_TOKEN" \
  -H "X-Kitchen-Id: $KITCHEN_ID" \
  -H "Content-Type: application/json" \
  -d '{"idempotency_key":"<uuid>","rows":[{"item_id":"itm_81c2","delta":"-0.250","reason":"used"}]}'
```

JavaScript:

```js
const response = await fetch(
  `https://larder.example.invalid/api/v2/kitchens/${kitchenId}/adjustments`,
  {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Kitchen-Id': kitchenId,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      idempotency_key: '<uuid>',
      rows: [{ item_id: 'itm_81c2', delta: '-0.250', reason: 'used' }],
    }),
  },
)
const data = await response.json()
```

Python:

```python
response = requests.request(
    "POST",
    f"https://larder.example.invalid/api/v2/kitchens/{kitchen_id}/adjustments",
    headers={
        "Authorization": f"Bearer {token}",
        "X-Kitchen-Id": kitchen_id,
    },
    json={"idempotency_key":"<uuid>","rows":[{"item_id":"itm_81c2","delta":"-0.250","reason":"used"}]},
    timeout=10,
)
data = response.json()
```

Go:

```go
req, err := http.NewRequest("POST", "https://larder.example.invalid/api/v2/kitchens/"+kitchenID+"/adjustments", bytes.NewReader(payload))
if err != nil {
	return err
}
req.Header.Set("Authorization", "Bearer "+token)
req.Header.Set("X-Kitchen-Id", kitchenID)
req.Header.Set("Content-Type", "application/json")
resp, err := client.Do(req)
```

## Pagination

Listings are cursor-based. Pass `limit` (at most 200) and follow `next_cursor` until it is
absent. A cursor expires 10 minutes after it was issued. When it has expired, restart the
listing from the beginning; retrying the same cursor never works.

## Rate limits

Larder limits requests per token (see Background for how we found out). When the limit is
reached it answers 429 with a `Retry-After` header in seconds. Wait that long and retry.
Use bulk adjustments instead of one request per item.

## Error codes

Every error response has the shape `{ "code": "LARDER-4091", "message": "...", "request_id": "..." }`.

| Code          | HTTP | Meaning                                                 | What to do                                                |
| ------------- | ---- | ------------------------------------------------------- | --------------------------------------------------------- |
| `LARDER-4001` | 400  | Request body is not valid JSON                          | Fix the payload; do not retry                             |
| `LARDER-4002` | 400  | Unknown field in the request body                       | Remove the field; v2 rejects extras                       |
| `LARDER-4003` | 400  | `quantity` is not a decimal string                      | Send `"2.500"`, not `2.5`                                 |
| `LARDER-4004` | 400  | `quantity` has more than three decimal places           | Round to three places first                               |
| `LARDER-4005` | 400  | `unit` is not one of the kitchen's units                | List units with `GET /kitchens/{id}/units`                |
| `LARDER-4006` | 400  | `limit` is above 200                                    | Lower `limit`; page instead                               |
| `LARDER-4007` | 400  | Cursor is malformed                                     | Restart the listing without a cursor                      |
| `LARDER-4008` | 400  | More than 100 rows in a bulk adjustment                 | Split the batch                                           |
| `LARDER-4009` | 400  | Adjustment would make stock negative                    | Refetch the item and recompute                            |
| `LARDER-4010` | 400  | `reason` is missing on an adjustment                    | Send one of `used`, `bought`, `spoiled`, `count`          |
| `LARDER-4011` | 401  | Token is missing                                        | Send the `Authorization` header                           |
| `LARDER-4012` | 401  | Token has expired                                       | Refresh once with `POST /auth/refresh`, then retry        |
| `LARDER-4013` | 401  | Token signature is invalid                              | Do not retry; ask for a new token                         |
| `LARDER-4014` | 401  | Refresh token has expired                               | Stop and ask the user to sign in again                    |
| `LARDER-4031` | 403  | Token lacks the `stock:write` scope                     | Ask for a token with the scope; do not retry              |
| `LARDER-4032` | 403  | Kitchen is read-only during a stock count               | Wait for the count to close; tell the user                |
| `LARDER-4033` | 403  | Bulk adjustments are disabled for this kitchen          | Fall back to single adjustments                           |
| `LARDER-4041` | 404  | Item does not exist in this kitchen                     | Check `X-Kitchen-Id` before assuming it is gone           |
| `LARDER-4042` | 404  | `X-Kitchen-Id` is missing or does not match the token   | Send the kitchen the token was issued for                 |
| `LARDER-4043` | 404  | Kitchen has been archived                               | Stop; nothing can be written                              |
| `LARDER-4044` | 404  | Adjustment id is unknown                                | List adjustments again; ids are not stable across exports |
| `LARDER-4091` | 409  | `If-Match` etag is stale                                | Refetch the item and retry once                           |
| `LARDER-4092` | 409  | Item was merged into another item                       | Follow `merged_into` and retry there                      |
| `LARDER-4093` | 409  | A bulk adjustment with this idempotency key already ran | Treat as success; read the earlier result                 |
| `LARDER-4101` | 410  | Cursor has expired                                      | Restart the listing; do not reuse the cursor              |
| `LARDER-4102` | 410  | API v1 path                                             | Use the v2 path; v1 is switched off                       |
| `LARDER-4121` | 412  | `If-Match` header is missing on a write                 | Fetch the item first and send its etag                    |
| `LARDER-4151` | 415  | `Content-Type` is not `application/json`                | Set the header                                            |
| `LARDER-4221` | 422  | Item is archived                                        | Unarchive first, or skip the row                          |
| `LARDER-4222` | 422  | `unit` cannot be converted to the item's unit           | Convert on the client; Larder does not                    |
| `LARDER-4223` | 422  | Adjustment is dated in the future                       | Use the current time                                      |
| `LARDER-4291` | 429  | Rate limit reached for this token                       | Wait `Retry-After` seconds, then retry                    |
| `LARDER-4292` | 429  | Too many concurrent bulk adjustments                    | Run bulk adjustments one at a time                        |
| `LARDER-5001` | 500  | Unhandled server error                                  | Retry once after 2 seconds, then report                   |
| `LARDER-5002` | 500  | Stock ledger is inconsistent                            | Do not retry; report with the request id                  |
| `LARDER-5021` | 502  | Upstream supplier feed is down                          | Reads still work; writes are queued                       |
| `LARDER-5031` | 503  | Maintenance window                                      | Wait `Retry-After` seconds                                |
| `LARDER-5032` | 503  | Kitchen is being migrated                               | Retry after 60 seconds, at most three times               |
| `LARDER-5041` | 504  | Ledger write timed out                                  | Refetch before retrying; the write may have landed        |
| `LARDER-5042` | 504  | Bulk adjustment timed out                               | Poll `GET /adjustments/{id}`; do not resend               |

## Skill changelog

- August: first version, v1 only, written from the wiki page.
- September: added the Python examples when Pantry's worker moved off Node.
- October: rewrote for v2 after the sync incident; added the error table.
- November: added Go examples for the new export tool. The table keeps growing.
