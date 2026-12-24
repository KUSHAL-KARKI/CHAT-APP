import express from "express";
import { login, logout, signup } from "../controller/auth.controller.js";
import protectRoute from "../middleware/protectRoute.js";
const router = express.Router();

router.post("/login", login);
router.post("/logout", logout);
router.post("/signup", signup);
router.get("/me", protectRoute, (req, res) => {
  res.status(200).json({
    _id: req.user._id,
    fullName: req.user.fullName,
    username: req.user.username,
  });
});

export default router;
