import User from "../model/user.model.js";
import bcrypt from "bcryptjs";
import generateTokenAndSetCookie from "../utils/generateToken.js";

const isNonEmptyString = (v) => typeof v === "string" && v.trim().length > 0;

export const signup = async (req, res) => {
  try {
    const { fullName, username: rawUsername, password, confirmPassword, gender } =
      req.body || {};

    if (
      ![fullName, rawUsername, password, confirmPassword, gender].every(
        isNonEmptyString,
      )
    ) {
      return res.status(400).json({ error: "Please fill in all the fields" });
    }

    const username = rawUsername.trim().toLowerCase();

    if (username.length < 3) {
      return res
        .status(400)
        .json({ error: "Username must be at least 3 characters" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: "Password must be at least 6 characters" });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: "Password didn't match" });
    }
    if (!["male", "female"].includes(gender)) {
      return res.status(400).json({ error: "Invalid gender" });
    }

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ error: "Username already exist" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashPassword = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      fullName: fullName.trim(),
      username,
      password: hashPassword,
      gender,
    });

    // Set the cookie only after the user is saved
    generateTokenAndSetCookie(newUser._id, res);
    res.status(201).json({
      _id: newUser._id,
      fullName: newUser.fullName,
      username: newUser.username,
      loggedIn: true,
      message: "Signup success",
    });
  } catch (error) {
    // Two signups with the same username at the same time
    if (error.code === 11000) {
      return res.status(400).json({ error: "Username already exist" });
    }
    console.log("error in signup", error.message);
    res.status(500).json({ error: "internal server error" });
  }
};

export const login = async (req, res) => {
  try {
    const { username, password } = req.body || {};

    if (!isNonEmptyString(username) || !isNonEmptyString(password)) {
      return res.status(400).json({ error: "Please fill in all fields" });
    }

    const user = await User.findOne({
      username: username.trim().toLowerCase(),
    });
    const isPasswordCorrect = user
      ? await bcrypt.compare(password, user.password)
      : false;

    if (!isPasswordCorrect) {
      return res.status(400).json({ error: "Username or Password Incorrect" });
    }

    generateTokenAndSetCookie(user._id, res);
    res.status(200).json({
      _id: user._id,
      fullName: user.fullName,
      username: user.username,
      loggedIn: true,
      message: "login success",
    });
  } catch (error) {
    console.log("error in login", error.message);
    res.status(500).json({ error: "internal server error" });
  }
};

export const logout = (req, res) => {
  try {
    res.cookie("jwt", "", {
      maxAge: 0,
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV !== "development",
    });
    res.status(200).json({ message: "Logout Successfully" });
  } catch (error) {
    console.log("error in logout", error.message);
    res.status(500).json({ error: "internal server error" });
  }
};
