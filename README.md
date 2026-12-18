# BookStore

A full-stack bookstore web application for exploring a book catalogue and discovering authors. Users can create an account, sign in, browse books and authors, search the catalogue, and view individual book details.

The frontend is built with **Next.js and React**, and communicates with a separate BookStore backend through a server-side API proxy.

## Screenshots

### Home

<!-- Add the home page screenshot at docs/screenshots/home.png -->
![BookStore home page](docs/screenshots/home.png)

### Login

<!-- Add the login page screenshot at docs/screenshots/login.png -->
![BookStore login page](docs/screenshots/login.png)

### Book details

<!-- Add a book details screenshot at docs/screenshots/book.png -->
![Book details page](docs/screenshots/book.png)

> Screenshots are placeholders for now. Add the corresponding images under `docs/screenshots/` to display them here.

## Features

- **Authentication** — account registration and sign-in.
- **Session handling** — keeps the signed-in session in browser storage and synchronizes session changes across tabs.
- **Home page** — displays featured books and authors.
- **Book discovery** — browse a paginated catalogue and search by book title.
- **Author discovery** — browse authors and search by first name, last name, or nationality.
- **Detail pages** — view individual book and author information, including an author's books.
- **Profile management** — view and update the signed-in user's username and email.
- **Backend proxy** — forwards API requests through Next.js so the backend API key stays on the server.

## Tech stack

| Area | Technologies |
| --- | --- |
| Framework | Next.js 16 (App Router) |
| UI | React 19, Tailwind CSS 4 |
| Language | TypeScript |
| HTTP client | Axios |
| Package manager | pnpm |

## Getting started

### Prerequisites

- Node.js
- pnpm (the repository specifies pnpm `12.3.4`)
- Access to a running BookStore backend API

### 1. Clone the repository

```bash
git clone https://github.com/Sief-Ali/bookstore.git
cd bookstore
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Configure environment variables

Copy the example file to create your local environment configuration:

```bash
cp .env.example .env.local
```

Then edit `.env.local` and set your actual backend host and API key.

| Variable | Description |
| --- | --- |
| `API_HOST` | Hostname or URL of the backend API. |
| `API_BASE` | Backend API base path. Defaults to `/api` when omitted. |
| `API_KEY` | API key sent by the server-side proxy to the backend. Keep it private. |
| `JWT_EXPIRES_IN` | JWT lifetime setting for the backend; the frontend proxy does not use this value directly. |
| `NODE_ENV` | Node.js runtime environment. Next.js manages this automatically for normal development and production commands. |

Only `API_HOST`, `API_BASE`, and `API_KEY` are required by this frontend's backend proxy. The other two settings are included as backend configuration references and can be omitted from the frontend's `.env.local` unless your setup needs them.

Never commit `.env.local` or put the API key in a `NEXT_PUBLIC_*` variable.

### 4. Start the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

The backend must be reachable using the configured `API_HOST` and `API_BASE` values for authentication and catalogue data to work.

## Available scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Next.js development server. |
| `pnpm build` | Create a production build. |
| `pnpm start` | Start the production server after building. |
| `pnpm lint` | Run ESLint. |
| `pnpm lint:fix` | Run ESLint and automatically fix supported issues. |

## Application routes

| Route | Description |
| --- | --- |
| `/` | Authenticated home page with featured books and authors. |
| `/login` | Sign-in page. |
| `/register` | Account registration page. |
| `/discover/books` | Search and browse books with pagination. |
| `/discover/authors` | Search and browse authors with pagination. |
| `/book/[id]` | Book details. |
| `/author/[id]` | Author details and related books. |
| `/profile` | View and edit the signed-in user's profile. |

Unauthenticated visitors are redirected to the login page for protected application areas.

## Backend communication

The frontend sends API requests to the local Next.js route at `/backend-api/*`. The server-side route forwards them to the configured backend:

1. The proxy builds the upstream URL using `API_HOST`, `API_BASE`, and the requested route.
2. It attaches the private `x-api-key` header.
3. If the request includes an authenticated session token, the proxy forwards it as `x-auth-token`.
4. The backend response is returned to the frontend.

This keeps the backend API key out of browser-side code. The application expects the backend to provide the authentication, users, books, and authors endpoints it consumes.

For backend implementation and API reference material, see the [BookStore backend repository](https://github.com/Sief-Ali/bookstore-backend) and the [BookStore API documentation](https://github.com/Sief-Ali/books-api-docs).

## Project structure

```text
src/
├── app/
│   ├── (auth)/          # Login and registration pages
│   ├── author/          # Author detail pages
│   ├── backend-api/     # Server-side backend proxy
│   ├── book/            # Book detail pages
│   ├── discover/        # Book and author discovery pages
│   ├── profile/         # User profile
│   └── page.tsx         # Home page
├── components/
│   ├── authors/         # Author UI components
│   ├── books/           # Book UI components
│   ├── layouts/         # Shared layout components
│   └── ui/              # Reusable UI primitives
├── hooks/               # Data-fetching hooks
├── lib/                 # API client and data helpers
└── stores/              # Authentication session state
```

## Related repositories

- [BookStore backend](https://github.com/Sief-Ali/bookstore-backend)
- [BookStore API documentation](https://github.com/Sief-Ali/books-api-docs)

---

Built by [Sief Ali](https://github.com/Sief-Ali).
