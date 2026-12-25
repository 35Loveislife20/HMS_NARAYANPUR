const { pool } = require("../config/db");

// Copy active departments of the template hospital into a new hospital
const copyDefaultDepartments = async (hospitalId) => {
    const templateId = Number(process.env.TEMPLATE_HOSPITAL_ID);

    if (!templateId || templateId === Number(hospitalId)) {
        return 0;
    }

    const [result] = await pool.query(
        `
        INSERT INTO departments (hospital_id, name, description, status)
        SELECT ?, t.name, t.description, t.status
        FROM departments t
        WHERE t.hospital_id = ?
          AND t.status = 'active'
          AND NOT EXISTS (
              SELECT 1 FROM departments d
              WHERE d.hospital_id = ? AND d.name = t.name
          )
        `,
        [hospitalId, templateId, hospitalId]
    );

    return result.affectedRows;
};

module.exports = { copyDefaultDepartments };
