This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Backend API configuration

Set `API_HOST`, `API_BASE`, and `API_KEY` in the server's `.env` file. Browser requests
to `/backend-api/*` are forwarded server-side to `API_HOST` + `API_BASE` + the requested route.
The server adds the `x-api-key` header and forwards the signed-in user's
`bookstore_token` as the `x-auth-token` header. The API key is never exposed to the
browser. Do not prefix it with `NEXT_PUBLIC_` or commit `.env`.

## Loading books and authors

Use `useBooks({ page, limit, search, authorId })` and `useAuthors({ page, limit, search })`
from `src/hooks` for list data. Results are cached in memory for 30 seconds by query
and session. Use `fetchBookById` or `fetchBooksByAuthor` from `src/lib/books.ts` for
book queries. `useBook` and `useAuthor` load detail records with the same cache.
Render supplied arrays with the reusable `Bookshelf` and `Authorshelf` components.
Author book lists use `/books/author/{authorId}` with the API's `page` and `limit`.
The discovery pages at `/discover/books` and `/discover/authors` provide paginated
catalog browsing with debounced backend search and seven results per page. Book search
matches titles; author search matches first name, last name, or nationality. Search
requests include the search term, page, and limit query parameters.
The profile at `/profile` always uses the authenticated user's stored ID for
`GET /users/{id}` and `PUT /users/{id}`; only `username` and `email` are editable.
The admin dashboard at `/admin` provides book and author create/update/delete
operations, user listing/deletion, user creation through `POST /user`, and role
changes through `PATCH /users/{id}/admin`. User creation and role changes require
admin authorization at the API. Passwords are only requested during account creation
and are never listed or stored in the app's session. Both admin user operations follow
the live Swagger contract and validate the returned user record before updating the
dashboard.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
