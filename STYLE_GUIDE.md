# Bizagist Style Guide

This guide records patterns found in the instructor's React and Node practice projects. It describes observed style; it does not copy their domain logic. Where projects differ, the difference is called out. Bizagist's stated stack (React, Express, MongoDB, and Bootstrap 5 through a CDN) takes precedence over inconsistent practice examples.

## Project organization

The React project is a Vite app with index.html, src/main.jsx, src/App.jsx, and src subfolders for components, pages, and redux. Components and pages use descriptive PascalCase filenames, usually .jsx; Redux files use .js.

The Node project uses a root index.js entry point and separate routes/, controllers/, models/, middleware/, and views/ folders. Route and controller filenames use lowercase names with role suffixes (for example, user.routes.js, user.controller.js); EJS templates use camelCase names. Some demonstration routes remain directly in the entry point, so separation is not complete.

For Bizagist, use these folder roles when applicable and keep files grouped by responsibility. Do not copy practice project feature names or behavior.

## Modules and declarations

The React project sets "type": "module" and uses import/export. The Node project sets "type": "commonjs" and uses require/module.exports. Keep each project's module style consistent with its package configuration; the target stack may use ES modules or CommonJS, but the choice should be consistent throughout the Node application.

The instructor mostly uses const, with let for reassigned values. A few React files import React explicitly; others import only the hooks or APIs they use.

    const express = require('express');
    const app = express();

    import { useState } from "react";

## Functions and asynchronous code

The Node project uses arrow functions for route callbacks and named function declarations for controller handlers. React components are function components, usually declared as arrow functions and exported as default. Async work in controllers and form submissions generally uses async/await; the database connection in the entry point uses .then()/.catch().

    const registerUser = async (req, res) => {
      try {
        const user = await UserModel.create({
          firstname,
          lastname,
          email,
          password: hashedPassword,
        });
      } catch (error) {
        console.log(error);
      }
    };

Use async/await for request handlers that perform asynchronous work, with try/catch and a response for each outcome. Avoid mixing callback-based handling into a request when a promise-based API is available.

## Express, routing, middleware, and errors

The server creates an Express app in root index.js, loads dotenv, sets EJS as the view engine, adds URL-encoded and JSON body parsers plus CORS, mounts a router under /api/v1, and listens on process.env.PORT. Route files create an Express router and connect HTTP methods/paths to controller functions. Authentication middleware is passed directly to protected routes.

    const router = express.Router();
    router.post("/register", registerUser);
    module.exports = router;

Controllers typically use try/catch, return JSON with res.status(...).send(...), and use early returns for missing records. The entry point also contains teaching/demo routes and EJS rendering routes. For Bizagist, keep production routes in route modules and their request logic in controllers; return a clear status and message for expected failures, and avoid exposing internal error details.

## MongoDB and models

The Node project uses Mongoose, not the native MongoDB driver. It calls mongoose.connect(process.env.DB_URI) and uses Mongoose model methods such as create, findOne, find, findById, and document save(). The connection currently uses .then()/.catch().

Models are built with new mongoose.Schema({...}) and exported as a named model constant. The observed schema uses field-level type/required/trim options and schema options such as timestamps and strict mode.

    const UserSchema = new mongoose.Schema({
      email: { type: String, required: true, trim: true },
    }, { timestamps: true });

    const UserModel = mongoose.model("user", UserSchema);
    module.exports = UserModel;

Use Mongoose schemas and model methods for Bizagist if that remains the chosen MongoDB layer. Define fields and validation deliberately for each Bizagist collection.

## Environment variables

The Node entry point calls dotenv.config(); connection, port, JWT, mail, and Cloudinary configuration are read from process.env. The React project reads its API base URL through import.meta.env.VITE_BASE_URL. Keep secrets in environment configuration and never commit their values. Only variable names and usage were reviewed; secret values were not read.

## React, state, API calls, and routing

The practice frontend is React 19 with Vite, not CRA or CDN-loaded React. It mounts via createRoot in src/main.jsx and wraps the app in StrictMode, BrowserRouter, and Redux Provider. Components are function components. Observed hooks include useState, useMemo, useSelector, useDispatch, and router hooks. Redux Toolkit provides the store and slice; some state is also local component state.

Routing uses React Router's Routes, Route, Navigate, and Link. API requests use Axios, including axios.post(...); Formik and Yup are used for one form. Keep Bizagist routes and API calls consistent with its planned architecture rather than copying unrelated state or page behavior.

## Bootstrap and markup

The React project's index.html loads Bootstrap CSS and the bundle JavaScript from jsDelivr via CDN. JSX uses familiar classes such as card, card-body, btn, container, and flex utilities. The Node EJS templates also include Bootstrap CDN links and use classes such as card, list-group, and btn. Some EJS markup uses nonstandard/custom classes and unusual component attributes, so verify classes against Bootstrap 5 for Bizagist.

The practice CDN versions are inconsistent: React uses Bootstrap 5.3.8, while an EJS partial references Bootstrap 6.0.0-alpha.1. Bizagist explicitly calls for Bootstrap 5 through CDN, so use one official Bootstrap 5 CDN version consistently in its HTML template. Do not install Bootstrap through npm.

## Naming and formatting

- JavaScript variables and functions use camelCase; React component functions use PascalCase.
- React component files use PascalCase names; backend files generally use lowercase names with role suffixes.
- The React project mixes double and single quotes. Node files mostly use single quotes, with some double quotes.
- Semicolons are common but not universal. The React entry point and Redux slice often omit them; other React files and Node code generally include them.
- Indentation is usually two spaces in Node and many React files, though some JSX uses deeper or inconsistent spacing.
- Comments are mostly short explanatory notes, often informal in the teaching entry point; JSX also uses JSX comments. Prefer short, useful comments and avoid comments that restate the code.
- Formatting is not fully uniform. For Bizagist, use two-space indentation and consistent quotes/semicolons within each file rather than reproducing inconsistencies.

## House-style summary

The most repeated patterns are small focused files, camelCase identifiers, function-based React components, Express routers delegating to controller functions, Mongoose models, environment-based configuration, and async/await for most asynchronous request work. Treat these as the instructor's recurring patterns, while using the quality recommendations below for new Bizagist code.

## Deviations and recommendations for Bizagist

The practice code includes teaching/demo code as well as application code. The following are findings to keep out of Bizagist:

- A root-level registration route calls UserModel.create(req.body) even though UserModel is not imported in that entry point, and it accepts the entire request body. Route registration appears separately under /api/v1; clarify/remove duplicate or unfinished routes before using the pattern.
- The user controller returns user.password in the registration response. Although this is a bcrypt hash, password material should never be returned. Return only needed public profile data and the token.
- The user controller fetches all users behind authentication, but getUserById and updateUser routes do not use the authentication middleware. Protect routes and enforce authorization for reads and updates.
- Request values are not consistently validated or normalized before database operations. Validate inputs, normalize emails, constrain updates to allowed fields, and avoid passing request objects directly into model writes.
- CORS is enabled globally with cors() defaults. Restrict allowed origins to the Bizagist frontend in deployment.
- The auth middleware logs bearer tokens and decoded claims. Remove credential and personal data from logs; validate missing/malformed tokens and return consistently.
- The update controller hashes password unconditionally, so a profile update without a password can fail. Hash passwords only when a valid new password is provided.
- Database connection errors are logged, but the server still attempts to listen. For Bizagist, handle startup failure and avoid serving requests without a database connection.
- Errors are often logged directly and clients receive generic or inconsistent status codes. Keep detailed diagnostics server-side, use appropriate status codes, and avoid exposing secrets or stack traces.
- The practice root has a .env file. Its values were not inspected; ensure local secrets are excluded from version control and provide a safe example environment file instead.
- EJS templates escape values with <%= in the reviewed listing, while some frontend/backend code lacks consistent input validation. Keep output escaping and validate all inputs.

These are recommendations only; no practice code was changed.
