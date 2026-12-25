# Marsa Pay

A small payment service for a made-up company in Dubai. It is the project that **CipherClose**, a team of security agents, checks in its demo.

> **This is a demo.** Marsa Pay is not a real company. There are no real customers, cards or keys in this project. Do not use it to take real payments.

## Is this code bad on purpose?

No. It follows good practice for today:

| Part | How it works |
| --- | --- |
| Saved payments | AES-256-GCM, with a new random key for every payment |
| Passwords | scrypt with a random salt. The password is never saved |
| Logins | Signed, and they end after 15 minutes |
| Card numbers | Only the last four digits leave the vault |
| Customers | Each one can see only their own payments |
| Refunds | Can never add up to more than the payment |
| Activity log | Each line is tied to the one before, so edits show |
| Keys | Come from the environment. None are in the code |
| Abuse | Limits on request size, number of calls and login attempts |

Its main weakness is one that many companies have. The key of every payment is locked with **RSA** ([`src/vault.js`](src/vault.js)). A thief could copy the locked payments today, wait for a large quantum computer, and open them later. That is called "harvest now, decrypt later".

Logins ([`src/tokens.js`](src/tokens.js)) and the partner bank connection ([`src/partner.js`](src/partner.js)) also use methods a quantum computer could break. Receipt files ([`src/receipts.js`](src/receipts.js)) are named with MD5, which is old but protects nothing here.

## Run it

You need Node.js 24.8 or newer. There is nothing to install.

```sh
npm test       # runs every test with new keys
npm run try    # starts it on your computer with one test account
```

## Calls

| Call | What it does |
| --- | --- |
| `POST /login` | `{ "user", "password" }` gives a login token |
| `POST /payments` | `{ "name", "card", "amount" }` saves a payment |
| `GET /payments/:id` | Reads your own payment |
| `POST /payments/:id/refunds` | `{ "amount" }` refunds some or all of it |
| `POST /partner/handshake` | Agrees a key with the partner bank |
| `GET /health` | Says if the service is running |

Every payment call needs `Authorization: Bearer <token>`.

## Check that the demo is not scripted

1. Fork this project.
2. Change something. For example, add `rejectUnauthorized: false` to a request, or lock another field with `crypto.publicEncrypt`.
3. Paste the address of your fork into CipherClose.

It reads your version and reports what it finds. It runs the tests and the break-in only when the code is exactly the version it has reviewed. For any other version it reads the code, and says "unknown" for everything it did not test.

## What is missing for a real payment company

This is a small example. It has no hardware key store, card tokenisation, database, key rotation or outside security review, and it is not PCI DSS certified. TLS is expected to be handled in front of it.
