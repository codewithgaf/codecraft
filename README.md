# CodeCraftHub

CodeCraftHub is a beginner-friendly REST API for keeping track of courses you want to learn. It uses Node.js and Express, and stores course data in `courses.json` so no database is needed.

## Features

- Create, list, view, update, and delete courses
- Store course data in a local JSON file
- Validate required fields, dates, and course statuses
- Generate course IDs and creation timestamps automatically
- Create `courses.json` automatically when the server starts if it is missing

## Requirements

- Node.js and npm

## Installation and running

From the project directory, install the dependencies:

```bash
npm install
```

Start the server:

```bash
npm start
```

The API runs at <http://localhost:5000>. The course data is saved in the `courses.json` file beside `app.js`. Stop the server with `Ctrl+C`.

For development, you can also run `npm run dev` to restart the server when `app.js` changes.

## Course format

When creating a course, send these fields:

| Field | Requirements |
| --- | --- |
| `name` | Required, non-empty string |
| `description` | Required, non-empty string |
| `target_date` | Required date in `YYYY-MM-DD` format |
| `status` | Required: `Not Started`, `In Progress`, or `Completed` |

The server assigns `id` and `created_at` automatically. Example response (the timestamp is illustrative):

```json
{
  "id": 1,
  "name": "Python Basics",
  "description": "Learn Python fundamentals",
  "target_date": "2027-12-31",
  "status": "Not Started",
  "created_at": "2026-12-11T00:00:00.000Z"
}
```

## API endpoints

All endpoints use the `/api/courses` path. Request and response bodies use JSON.

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/courses` | Add a course |
| `GET` | `/api/courses` | Get all courses |
| `GET` | `/api/courses/stats` | Get the total number of courses and counts by status |
| `GET` | `/api/courses/:id` | Get one course by ID |
| `PUT` | `/api/courses/:id` | Update one or more course fields |
| `DELETE` | `/api/courses/:id` | Delete a course |

### Course statistics

```bash
curl http://localhost:5000/api/courses/stats
```

Example response:

```json
{
  "success": true,
  "total_courses": 3,
  "courses_by_status": {
    "Not Started": 1,
    "In Progress": 1,
    "Completed": 1
  }
}
```

### Add a course

```bash
curl -X POST http://localhost:5000/api/courses \
  -H 'Content-Type: application/json' \
  -d '{"name":"Python Basics","description":"Learn Python fundamentals","target_date":"2027-12-31","status":"Not Started"}'
```

### Get courses

```bash
curl http://localhost:5000/api/courses
curl http://localhost:5000/api/courses/1
```

### Update a course

Send one or more fields to update. For example, to change its status:

```bash
curl -X PUT http://localhost:5000/api/courses/1 \
  -H 'Content-Type: application/json' \
  -d '{"status":"In Progress"}'
```

### Delete a course

```bash
curl -X DELETE http://localhost:5000/api/courses/1
```

Successful requests return JSON with `success: true`. Invalid input returns HTTP `400`, a missing course returns `404`, and file or server errors return `500`.

## Project structure

```text
codecrafthub/
├── .gitignore        # Excludes installed dependencies from version control
├── app.js            # Express application and API routes
├── courses.json      # Course data (created automatically if missing)
├── package.json      # Project metadata and npm scripts
├── package-lock.json # Locked dependency versions
└── README.md         # Project documentation
```

## Troubleshooting

- **Cannot find module `express`:** Run `npm install` from the project directory.
- **Port 5000 is already in use:** Stop the other process using that port, or change `PORT` near the top of `app.js`.
- **Invalid JSON request body:** Check that the request has valid JSON and includes the `Content-Type: application/json` header.
- **Course data cannot be read:** Check that `courses.json` contains valid JSON. It should contain a JSON array, such as `[]` when there are no courses.
