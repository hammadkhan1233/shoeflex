ShoeFlex - Simple Shoe Ecommerce (Node.js + Express + MongoDB)

1. Install dependencies:
   npm install

2. Copy .env.example to .env and set:
   - MONGODB_URI (your Mongo connection string)
   - JWT_SECRET (any random secret)
   - PORT (optional, default 5000)

3. Start MongoDB server locally.

4. Run the project:
   npm start

5. Open in browser:
   http://localhost:5000

To seed some products, you can manually insert documents into the "products" collection
in your "shoeflex" database using MongoDB Compass or the shell. 
Each product document should roughly match the Product model fields in src/models/Product.js.
