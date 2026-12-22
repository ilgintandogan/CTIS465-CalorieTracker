# Process

We use this file to keep track of what we did, what we tested and where we are in the project. We update it while we work.

## Where we are now

Phase 1 is finished and it is on the `main` branch. We are working on the final part on the `final-improvements` branch so that main stays the same as what we submitted for phase 1.

Steps 14, 15, 16 and 17 are done. Users.API gives the tokens like in the guide and Calories.API checks them with the same security key, issuer and audience. Both APIs work through Gateway.API with Ocelot. We also added a small web page to Gateway.API to show the project working.

## Phase 1 (main branch)

- [x] Formed the group and chose our own domain (calorie tracker)
- [x] Sent the E-R diagram and got it approved (Category, Food, Meal, MealFood)
- [x] Created the entity classes in Calories.APP Domain
- [x] Added the DbSets to CaloriesDb
- [x] Added the connection string to appsettings.json
- [x] Registered CaloriesDb in Program.cs
- [x] Created the database with migration v1
- [x] Added a seed controller (`api/SeedDb`) to fill the tables with test data
- [x] Wrote the request, response and handler classes with MediatR for Categories, Foods and Meals
- [x] Registered MediatR in Program.cs
- [x] Copied the Templates folder to Calories.API
- [x] Scaffolded the controllers for Categories, Foods and Meals
- [x] Tested the endpoints with Swagger

## Final (final-improvements branch)

- [x] Step 14: JWT authentication with token and refresh token
  - [x] Added the JwtBearer package and the JWT models and service to CORE
  - [x] Users.APP with User, Role, UserRole and Status, UsersDb and migration v1
  - [x] Created Users.API and registered UsersDb in Program.cs
  - [x] CRUD features for Users, Roles and Statuses
  - [x] Token and RefreshToken handlers
  - [x] Users.API with TokensController and JWT and Swagger settings in Program.cs
  - [x] JWT settings in Calories.API with the same security key, issuer and audience
- [x] Step 15: Admin role authorization, one GET action with AllowAnonymous
  - All controllers have `[Authorize]`, so a token is needed
  - Post, Put and Delete actions have `[Authorize(Roles = "Admin")]`
  - `GET /api/Categories` has `[AllowAnonymous]`
- [x] Step 16: Testing the endpoints with JWT
- [x] Step 17: Gateway project with Ocelot
  - [x] Created Gateway.API, installed Ocelot and changed Program.cs like in the guide
  - [x] Added ocelot.json with the Users.API routes
  - [x] Calories.API routes in ocelot.json
  - [x] Token and RefreshToken routes in ocelot.json
- [x] Own account check (`IsOwnAccount`) in the get by id action of Users, like in the guide
- [x] CORS settings in Users.API and Calories.API, like in the guide
- [x] Web page (HTML, CSS and JavaScript) in `Gateway.API/wwwroot`

## Tests

### Phase 1

We ran Calories.API and tested everything from Swagger.

1. Ran `GET /api/SeedDb` first so the tables have data.
2. Categories: get all, get by id, add, update and delete worked. Deleting a category that has foods gives an error message, which is what we wanted.
3. Foods: get all, get by id, add (with a categoryId), update and delete worked.
4. Meals: get all, get by id, add (with foodIds), update and delete worked. The foods of a meal are listed in the response.

### Final

Users.API (we ran it and tested the token part):

1. `GET /api/SeedDb` adds the Admin and User roles and the users admin/admin and user/user.
2. `POST /api/Token` with admin/admin returns a JWT and a refresh token. With a wrong password it returns 404 "User not found!".
3. `GET /api/Roles` without a token returns 401. With the admin token it returns the roles. With the user token it returns 403 because only Admin can use it.
4. `GET /api/Status` works without a token because it has AllowAnonymous.
5. `POST /api/RefreshToken` with the JWT and refresh token returns a new JWT, and the new JWT also works for `GET /api/Roles`.

At first the admin token was also getting 403. The roles of the user were not loaded in the Token handler, so the role was not inside the token. We added the DbQuery with Include like in the guide and after that it worked.

Calories.API (we ran Users.API and Calories.API together and used the tokens from Users.API):

1. `GET /api/Categories` works without a token. `GET /api/Categories/1`, `GET /api/Foods` and `GET /api/Meals` return 401 without a token and work with the user token.
2. `POST /api/Categories` returns 401 without a token and 403 with the user token. With the admin token the category is created.
3. `DELETE /api/Categories/{id}` returns 403 with the user token and works with the admin token.
4. A wrong token returns 401.

Gateway.API (we ran Users.API and Gateway.API together with https):

1. `/weatherforecast` through the gateway returns the weather forecast from Users.API, so the gateway works.
2. `/api/status` works without a token. `/api/status/1` and `/api/roles` return 401 without a token.
3. With the admin token `/api/roles` and `/api/users/1` work through the gateway.
4. Get, post, put and delete work through the gateway for Categories, Foods, Meals, Users, Roles and Status with the admin token. Post, put and delete return 401 without a token and 403 with the user token.
5. `/api/users/1` returns 400 with the user token because it is not their own account. `/api/users/2` works.
6. `/api/token` and `/api/refreshtoken` work through the gateway. An old refresh token returns 404.

Tests 4, 5 and 6 were run with http ports in a temporary copy of ocelot.json.

Web page:

1. Admin can list, add, edit and delete. The user account can only list, and does not see the Users tab. Without a token only Categories can be listed, Foods and Meals return 401.
2. A duplicate name shows the error message from the API.
3. When the JWT expires, the page gets a new one with the refresh token.

In the guide the route is `/api/statuses`, but our controller is `StatusController` so the route is `/api/status`. We wrote `/api/status/{id}` in ocelot.json.

## Notes

- If the solution is opened with Visual Studio 2019 the projects do not load because the project is .NET 8. It has to be opened with Visual Studio 2022.
- The database file is not in the repo, so after cloning `update-database` has to be run once (it is explained in the README). Now there are two databases, so it has to be run for both Calories.APP and Users.APP.
- The `.gitignore` had a `*.app` rule for Mac and on Windows it was ignoring our `.APP` folders, so new files in Users.APP were not added to git. We added an exception for `Calories.APP/` and `Users.APP/`.
