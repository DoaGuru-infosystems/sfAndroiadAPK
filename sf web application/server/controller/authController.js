// const {users} = require('../data');
const {db} = require("../config/db");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const dotenv = require('dotenv');
dotenv.config();

const registerController = async (req, res, next) => {    
    try {
        const { name, number, email, password } = req.body;
        const checkUserQuery = `SELECT * FROM users WHERE email = ?`;
        db.query(checkUserQuery, [email], (err, result) => {
            if (err) {
              res.status(500).json({ error: "Internal server error" });
            } else {
              if (result.length > 0) {      
                return res.status(201).json({
                  error: "User already exists.",
                });
              } else {
                const insertUserQuery = `INSERT INTO users (
                    name, number, email, password) VALUES (?, ?, ?, ?)`;
      
                const insertUserParams = [ name, number, email, password ];
      
                db.query(
                  insertUserQuery,
                  insertUserParams,
                  (err, result) => {
                    if (err) {
                      res.status(500).json({ error: "Internal server error" });
                    } else {
                      console.log("User registered successfully");
                      return res.status(200).json({
                        success: true,
                        data: result,
                        message: "User registered successfully",
                      });
                    }
                  }
                );
              }
            }
          });
    } catch (e) {
        console.log("error");
        res.status(500).json({ error: e.message });

    }
}

const loginController = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        // console.log(email, password);
        if (!email || !password) {
          return res.status(404).send({
            success: false,
            message: "Invalid email or password",
          });
        }
        const qry = `SELECT * FROM users WHERE email = ?`;
        db.query(qry,[email], async(err, result) => {
          if(err){
            return res.status(500).json({
              success: false,
              message: "Internal server error",
            });
          }
          const user = result[0];
          const match = user.password == password;
          if(!match) {
            res.status(400).send({message: 'password invalid'});
          }
          res.status(200).send({
          success: true,
          message: "login successfully",
          user: {result},
        }); 
    });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
} 
const UserRegister = (req, res) => {
  const { fullName, mobileNumber, emailId, designation, password } = req.body;

  // Check if user already exists
  const checkUserQuery = 'SELECT * FROM task_users WHERE email_id = ?';
  db.query(checkUserQuery, [emailId], (checkErr, checkResult) => {
    if (checkErr) {
      return res.status(500).json({ error: 'Internal server error' });

    }

    if (checkResult.length > 0) {
      return res.status(400).json({ message: 'User with this email already exists.' });
    }

    // Proceed with registration
    const sql = 'INSERT INTO task_users (full_name, mobile_number, email_id, designation, password) VALUES (?, ?, ?, ?, ?)';
    db.query(sql, [fullName, mobileNumber, emailId, designation, password], (err, result) => {
      if (err) {
        return res.status(500).json({ error: 'Internal server error' });
      }
      res.status(200).json({ message: 'User registered successfully' });
    });
  });
};
const UserLogin = async (req, res) => {
  const { emailId, password } = req.body;

  const sql = "SELECT * FROM task_users WHERE email_id = ?";

  db.query(sql, [emailId], async (err, result) => {
    if (err) {
      return res
        .status(500)
        .send({ message: "Server error", error: err.message });
    }

    if (result.length === 0) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const user = result[0];

    if (user.employment_status === "inactive") {
      return res.status(403).send({
        message: "आपका खाता निष्क्रिय है। कृपया व्यवस्थापक से संपर्क करें।",
      });
    }

    let isMatch = false;

    // Try bcrypt comparison
    try {
      isMatch = await bcrypt.compare(password, user.password);
    } catch (err) {
      console.error("❌ Error comparing password:", err.message);
    }

    // If bcrypt fails, check plain text (legacy support)
    if (!isMatch) {
      isMatch = password === user.password;
    }

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email_id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.send({
      message: `सफल लॉगिन

आपका लॉगिन सफल रहा है। आपका स्वागत है! 

धन्यवाद!
`,
      user,
      token,
    });
  });
};




// Route to logout user 

const UserLogout = (req, res) => {
  //Clear the token 
  req.session.destroy((err) =>{
    if(err){
      return res.status(500).send('Failled to logout');
    }
    //clear cookies if used
    res.clearCookie('cookies');

    res.status(200).send('Logged out successfully');

  })
}

// Route to login Admin 
const AdminLogin = async (req, res) => {
  const { emailId, password } = req.body;
  const sql = "SELECT * FROM admin_users WHERE email_id = ?";
  db.query(sql, [emailId], async (err, result) => {
    if (err) {
      return res.status(500).send(err);
    }

    if (result.length > 0) {
      const user = result[0];

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ message: "invalid credentials" });
      }

      const token = jwt.sign(
        {
          id: user.id,
          role: user.role,
          email: user.email_id,
        },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
      );

      res.send({
        message: "एडमिन का लॉगिन सफलतापूर्वक हो गया है।",
        user: result[0],
      });
    } else {
      res.status(401).send({ message: "Invalid credentials" });

      console.log(message);
    }
  });
};

module.exports = {registerController, loginController, UserRegister, UserLogin, AdminLogin};