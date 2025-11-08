const User = require('../models/userModel');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

// Register a new user
exports.register = async (req, res) => {
  try {
    const { full_name, email, username, password } = req.body;

    // Simple check: Did user send all info?
    if (!full_name || !email || !username || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    // Check if username or email already exists
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({ message: 'Username or email already taken' });
    }
    // Hash the password before saving
    const hashedPassword = await bcrypt.hash(password, 10);
    // Save the new user
    const user = new User({
      full_name,
      email,
      username,
      password: hashedPassword
    });
    await user.save();
    res.status(201).json({ message: 'Registration successful' });
  } catch (error) {
    res.status(500).json({ message: 'Server error during registration' });
  }
};

// User login
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    // Check if both fields are present
    if (!username || !password) {
      return res.status(400).json({ message: 'Username (or email) and password required' });
    }
    // Find user (by username or email)
    const user = await User.findOne({
      $or: [{ username }, { email: username }]
    });
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }
    // Compare entered password with hashed password
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Wrong password' });
    }
    // Create JWT token
    const token = jwt.sign(
      { userId: user._id, username: user.username },
      process.env.SECRET_KEY,
      { expiresIn: '1d' }
    );
    res.status(200).json({ message: 'Login successful', token });
  } catch (error) {
    res.status(500).json({ message: 'Server error during login' });
  }
};

// Forgot Password
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'No user with that email' });
    }
    // Generate secure token
    const token = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = token;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour from now
    await user.save();

    // Use Nodemailer to send email
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: 'ecclisia@gmail.com',
        pass: 'eccli1203'
      }
    });

    const mailOptions = {
      to: user.email,
      from: 'YOUR_EMAIL@gmail.com',
      subject: 'Password Reset Link',
      text:
        `Hello,\n\n` +
        `You requested a password reset for your account. Please click the link below or copy it into your browser to reset your password:\n\n` +
        `http://localhost:8080/reset-password/${token}\n\n` +
        `If you did not request this, you can ignore this email.\n`
    };

    transporter.sendMail(mailOptions, (err, info) => {
      if (err) return res.status(500).json({ message: 'Failed to send email.' });
      res.json({ message: 'Password reset email sent! Please check your inbox.' });
    });
  } catch (error) {
    res.status(500).json({ message: 'Error handling forgot password.' });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const token = req.params.token;
    const { password } = req.body;

    // Find user matching reset token and check token expiration
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() } // token expiry must be in the future
    });

    if (!user) {
      return res.status(400).json({ message: 'Reset token is invalid or has expired.' });
    }

    // Validate password presence and strength here as needed

    // Hash the new password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update user's password and clear reset token fields
    user.password = hashedPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    res.json({ message: 'Password has been reset successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error during password reset.' });
  }
};
