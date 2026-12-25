const express = require("express");

const hospitalController = require("../controllers/hospital.controller");

const authMiddleware = require("../middleware/auth.middleware");
const { requireRole } = require("../middleware/role.middleware");
const { updateHospitalSettings } = require("../controllers/hospital.settings.controller");
const { copyDefaultDepartments } = require("../services/hospitalDefaults.service");

const router = express.Router();

/* Hospital admin can access only own hospital */
const ownHospitalOnly = (req, res, next) => {
    if (req.user && req.user.role === "super_admin") return next();

    const userHospitalId =
        req.user?.hospital_id ??
        req.user?.hospitalId ??
        req.user?.hospital?.id ??
        null;

    if (
        userHospitalId !== null &&
        String(userHospitalId) === String(req.params.id)
    ) {
        return next();
    }

    return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource",
    });
};

/* Add default departments after a hospital is created (201) */
const seedAfterCreate = (req, res, next) => {
    const send = res.json.bind(res);

    res.json = (body) => {
        if (res.statusCode !== 201 || !body?.hospital?.id) {
            return send(body);
        }

        copyDefaultDepartments(body.hospital.id)
            .then((count) => send({ ...body, departmentsAdded: count }))
            .catch((error) => {
                console.error("DEFAULT DEPARTMENTS ERROR:", error.message);
                send(body);
            });

        return res;
    };

    next();
};

/* PUBLIC READ ROUTES */
router.get("/", hospitalController.getAllHospitals);
router.get("/search", hospitalController.searchHospitals);

/* SUPER ADMIN ONLY */
router.post("/", authMiddleware, requireRole("super_admin"), seedAfterCreate, hospitalController.createHospital);
router.post("/:id/send-welcome", authMiddleware, requireRole("super_admin"), hospitalController.sendHospitalWelcome);
router.post("/:id/send-credentials", authMiddleware, requireRole("super_admin"), hospitalController.sendHospitalCredentials);
router.get("/:id/registration-certificate", authMiddleware, requireRole("super_admin"), hospitalController.printHospitalCertificate);
router.post("/:id/reset-admin-password", authMiddleware, requireRole("super_admin"), hospitalController.resetHospitalAdminPassword);

/* HOSPITAL SETTINGS */
router.put("/:id/settings", authMiddleware, requireRole("super_admin", "hospital_admin"), ownHospitalOnly, updateHospitalSettings);

router.put("/:id", authMiddleware, requireRole("super_admin"), hospitalController.updateHospital);
router.delete("/:id", authMiddleware, requireRole("super_admin"), hospitalController.deleteHospital);
router.get("/:id", hospitalController.getHospitalById);

module.exports = router;
