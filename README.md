# Calorie Tracker

CTIS 465 Microservice Development with .NET project.

Team members: Ilgın Tandoğan, Yiğitcan Karagöz, Kerem Sönmez

## Projects

| Project | Description |
|---|---|
| `CORE` | Base classes: `Record`, `CommandResponse`, `Service`, `DbService`, and the JWT models and service under `Authentication` |
| `Calories.APP` | Domain entities (Category, Food, Meal, MealFood), `CaloriesDb` context, migrations and MediatR request, response and handler classes under `Features` |
| `Calories.API` | Web API with Categories, Foods and Meals controllers, and the `api/SeedDb` action |
| `Users.APP` | Domain entities (User, Role, UserRole, Status), `UsersDb` context, migrations, and the Users, Roles, Statuses and Authentication features |
| `Users.API` | Web API with Users, Roles, Status and Tokens controllers, and the `api/SeedDb` action |
| `Gateway.API` | Ocelot gateway for both APIs (`ocelot.json`) and the web page under `wwwroot` |

Relationships: Category 1 to many Food, Meal many to many Food through MealFood, Status 1 to many User, User many to many Role through UserRole.

## Running the project

The SQLite database files (`CaloriesDB.db` and `UsersDB.db`) are not stored in the repository, so they must be created once after cloning.

1. Open `CalorieTracker.sln` in Visual Studio 2022.
2. Create the databases:
   - Visual Studio: Tools -> NuGet Package Manager -> Package Manager Console. Run `update-database` twice:
     - `Calories.API` as startup project and `Calories.APP` as Default Project
     - `Users.API` as startup project and `Users.APP` as Default Project
   - Or from the terminal in the solution folder:
     ```
     dotnet tool install -g dotnet-ef --version 8.*
     dotnet ef database update -p Calories.APP -s Calories.API
     dotnet ef database update -p Users.APP -s Users.API
     ```
3. Trust the development certificate once, because the gateway calls the APIs with https:
   ```
   dotnet dev-certs https --trust
   ```
4. Set `Users.API`, `Calories.API` and `Gateway.API` as multiple startup projects and run them with the `https` profile. Or run each one in its own terminal:
   ```
   dotnet run --project Users.API --launch-profile https
   dotnet run --project Calories.API --launch-profile https
   dotnet run --project Gateway.API --launch-profile https
   ```
5. Fill the tables with initial data by opening each address once:
   - `https://localhost:7005/api/SeedDb`
   - `https://localhost:7176/api/SeedDb`
6. Open `https://localhost:7180`. The page gets a token for the seeded `admin` account automatically. Use the Account list to try the `user` account or no token.

| Project | Address |
|---|---|
| Gateway.API and web page | `https://localhost:7180` |
| Users.API Swagger | `https://localhost:7005/swagger` |
| Calories.API Swagger | `https://localhost:7176/swagger` |

## Endpoints

All routes below except `SeedDb` can be called through the gateway.

| Method | Route | Who can use it |
|---|---|---|
| POST | `/api/Token`, `/api/RefreshToken` | Everyone |
| GET | `/api/Categories`, `/api/Status` | Everyone |
| GET | `/api/Foods`, `/api/Meals`, `/api/Users` | Logged in users |
| GET | `/api/Categories/{id}`, `/api/Foods/{id}`, `/api/Meals/{id}` | Logged in users |
| GET, DELETE | `/api/Users/{id}` | Admin, or the user for their own account |
| PUT | `/api/Users` | Admin, or the user for their own account |
| GET | `/api/Roles`, `/api/Roles/{id}`, `/api/Status/{id}` | Admin |
| POST, PUT | `/api/{controller}` (id in the body for PUT), except PUT `/api/Users` | Admin |
| DELETE | `/api/{controller}/{id}`, except `/api/Users/{id}` | Admin |
| GET | `/api/SeedDb` (directly on each API) | Everyone. Deletes all data and inserts initial data |

The JWT expires after 5 minutes. The web page gets a new one with the refresh token automatically. In Swagger, click Authorize and paste the `jwt` value from the Token response, which already starts with `Bearer`.

Example request bodies:

**POST /api/Foods**

```json
{ "name": "Broccoli", "servingDescription": "1 cup (91 g)", "calories": 31, "proteinGrams": 2.5, "isVegan": true, "categoryId": 4 }
```

**POST /api/Meals**

Meal types are 0 (Breakfast), 1 (Lunch), 2 (Dinner), and 3 (Snack).

```json
{ "title": "Lunch Plate", "mealType": 1, "mealDate": "2026-11-10T12:30:00", "notes": "", "foodIds": [1, 3] }
```
