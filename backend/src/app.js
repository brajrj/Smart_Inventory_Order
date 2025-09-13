const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./db/db');
require('dotenv').config();

const authRoutes = require('./routes/auth.routes');
const foodRoutes = require('./routes/product.routes');
const { errorHandler } = require('./middlewares/error.middleware');

connectDB();

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/auth', authRoutes);
app.use('/api/food', foodRoutes);

app.get('/', (req, res) => res.send('Inventory API running'));
app.use(errorHandler);

module.exports = app;
