const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/authController');
const { forgotPassword } = require('../controllers/authController');
const { resetPassword } = require('../controllers/authController');
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);



// Route for user registration
router.post('/register', register);

// Route for user login
router.post('/login', login);

module.exports = router;
