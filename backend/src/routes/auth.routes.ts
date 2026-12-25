
import { Router } from "express";
import {
  register,
  login,
  getMe,
  updateMe,
  logout,
  forgotPassword,
  setRecoverySecret,
  changePassword,
} from "../controllers/auth.controller";
import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.get("/me", authenticate, getMe);
router.patch("/me", authenticate, updateMe);
router.patch("/recovery-secret", authenticate, setRecoverySecret);
router.patch("/change-password", authenticate, changePassword);
router.post("/logout", logout);

export default router;
