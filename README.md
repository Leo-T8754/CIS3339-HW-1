# CIS 3339 Homework 1 — Student Management

A Vue 3 application for managing students, courses, and enrollment. Express serves the production Vue build and the REST API. MongoDB stores all records locally.

## Requirements

- Node.js 20.19+ within the 20.x line, or Node.js 22.12 or newer, with npm
- [MongoDB Community Edition](https://www.mongodb.com/docs/manual/administration/install-community/), installed locally
- A modern web browser

## Start MongoDB Community Edition

Use the default local address and port, `127.0.0.1:27017`.

| Platform | Startup |
| --- | --- |
| Windows | Install using the MSI and select **Install MongoD as a Service**. If the service is stopped, open PowerShell as Administrator and run `Start-Service MongoDB`. |
| macOS | If installed through Homebrew, run `brew services start mongodb-community@8.0` with the version you installed. |
| Linux with systemd | If installed through the MongoDB package repository, run `sudo systemctl start mongod`. |

See the installation guides for [Windows](https://www.mongodb.com/docs/v8.0/tutorial/install-mongodb-on-windows/), [macOS](https://www.mongodb.com/docs/v8.0/tutorial/install-mongodb-on-os-x/), or [Ubuntu](https://www.mongodb.com/docs/v8.0/tutorial/install-mongodb-on-ubuntu/).

## Install, build, and run

From the repository root:

```sh
npm ci
npm run build
npm start
```

Open [http://localhost:3000](http://localhost:3000). Express also serves the Vue application on direct visits to [Courses](http://localhost:3000/courses) and [Enrollment](http://localhost:3000/enrollment).

`npm start` loads the committed `.env`:

| Variable | Value | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/cis3339_homework1` | Local MongoDB server and assignment database |
| `PORT` | `3000` | Port for Express |

Startup creates the three collections, schema validators, and indexes automatically. An empty MongoDB installation is ready to use as soon as the server starts.

For frontend development, keep Express running and use `npm run dev` in a second terminal. Vite prints its development URL and proxies API requests to Express.

## How the app fits together

- Vue Router provides the Students, Courses, and Enrollment pages. Each view uses the Composition API. Pinia shares student and course data across views.
- Students and courses have unique IDs. The app trims fields and normalizes ID capitalization and spacing while preserving leading zeros. Student search matches any part of the name, ignoring case.
- MongoDB enforces uniqueness for each student–course pair. The API verifies both records before enrollment. The local app runs as one Express process, which serializes writes and removes related enrollments before deleting a student or course.
- The Enrollment page fetches its choices from the API. The course roster joins enrollment records to their corresponding students in MongoDB.

| Method | Endpoint | Operation |
| --- | --- | --- |
| GET | `/api/students` | List students. Add `?name=John` to search. |
| POST | `/api/students` | Add a student using `name`, `id`, `phone`, and `zip`. |
| DELETE | `/api/students/:id` | Delete a student and their enrollments. |
| GET | `/api/courses` | List courses. |
| POST | `/api/courses` | Add a course using `id` and `name`. |
| DELETE | `/api/courses/:id` | Delete a course and its enrollments. |
| POST | `/api/enrollments` | Enroll an existing student using `studentId` and `courseId`. |
| GET | `/api/courses/:id/students` | List students enrolled in a course. |

## Quick verification

1. Add John (1001, 555-1234, 77001) and Jane (1002, 555-5678, 77002). Search for John and try adding a second student with ID 1001.
2. Add CIS 3339 (Enterprise Applications Development) and CIS 3368 (Advanced Object-Oriented Programming). Try adding CIS 3339 again.
3. Enroll both students in CIS 3339. Try enrolling either student again and confirm that the roster lists each student once.
4. Delete John from his search result. Open the CIS 3339 roster and confirm that only Jane appears. Delete a course and confirm that its enrollments are removed.
5. Restart Express with `npm start` and check that the remaining data is still present. Refresh either routed page to verify direct navigation.
