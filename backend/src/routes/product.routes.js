const express = require('express');
const router = express.Router();
const {
  createFood, getFoods, getFood, updateFood, deleteFood,
  placeOrder, getOrders, topSelling, salesHistory
} = require('../controllers/product.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

// Products
router.post('/products', authMiddleware, createFood);
router.get('/products', authMiddleware, getFoods);
router.get('/products/:id', authMiddleware, getFood);
router.put('/products/:id', authMiddleware, updateFood);
router.delete('/products/:id', authMiddleware, deleteFood);

// Orders
router.post('/orders', authMiddleware, placeOrder);
router.get('/orders', authMiddleware, getOrders);

// Dashboard
router.get('/top-products', authMiddleware, topSelling);
router.get('/sales-history', authMiddleware, salesHistory);

module.exports = router;
