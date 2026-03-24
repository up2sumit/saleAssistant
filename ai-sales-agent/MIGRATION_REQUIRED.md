# Phase 2 Migration — Action Required

The schema has been updated to PostgreSQL. To complete the migration, run these steps once PostgreSQL is installed and running:

## 1. Install PostgreSQL
Download from: https://www.postgresql.org/download/windows/

## 2. Create the database
```bash
psql -U postgres -c "CREATE DATABASE ai_sales_agent_dev;"
```

## 3. Update your `.env`
```
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/ai_sales_agent_dev"
```

## 4. Run the migration
```bash
cd apps/api-server
pnpm db:migrate
# When prompted for migration name, type: init_postgresql
```

## 5. Seed demo data
```bash
pnpm seed
```

## 6. Verify the server starts
```bash
pnpm dev
# Expected: Server starts, Prisma connects to PostgreSQL
```

Delete this file after completing the migration.
