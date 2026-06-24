# 🚔 CrimeLens – AI-Powered Crime Analysis & Management System

CrimeLens is a full-stack web application designed to assist law enforcement agencies in crime management and investigation. The platform provides dedicated **Admin** and **Police** portals, enabling efficient case management, crime reporting, and AI-powered image analysis.

By leveraging the **Google Gemini API**, CrimeLens can analyze uploaded images and generate insights related to potential criminal activities, helping authorities make faster and more informed decisions.

---

## ✨ Features

### 👮 Police Portal
- Register and manage crime cases
- Upload crime scene images
- Track case status and investigation progress
- View AI-generated crime insights

### 🛡️ Admin Portal
- Manage police officers and user accounts
- Monitor all reported crime cases
- Review investigation updates
- Access system-wide crime records

### 🤖 AI-Powered Crime Analysis
- Analyze uploaded images using Gemini API
- Generate crime-related descriptions and insights
- Assist in identifying suspicious activities
- Enhance investigation workflows with AI support

### 🔐 Security & Access Control
- Role-based authentication (Admin & Police)
- Secure user login and authorization
- Protected routes and data access

---

## 🛠️ Tech Stack

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3

### Backend
- Node.js
- Express.js

### Database
- MySQL

### AI Integration
- Google Gemini API

---

## 📂 Project Structure

```bash
crimelens55/
│
├── backend/
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   ├── config/
│   └── server.js
│
├── crime_lens/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── assets/
│
├── package.json
├── package-lock.json
└── README.md
```

---

## 🚀 Installation

### Clone the Repository

```bash
git clone https://github.com/your-username/crimelens55.git
cd crimelens55
```

### Install Dependencies

Frontend:

```bash
cd crime_lens
npm install
npm start
```

Backend:

```bash
cd backend
npm install
npm start
```

### Configure Environment Variables

Create a `.env` file inside the backend directory:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=crimelens
GEMINI_API_KEY=your_gemini_api_key
```

---

## 🎯 Key Functionalities

- Crime case registration and management
- AI-based image crime analysis
- Admin and Police role management
- Secure authentication and authorization
- Real-time case monitoring
- Centralized crime record storage

---

## 📈 Future Enhancements

- Crime prediction using Machine Learning
- Interactive crime heatmaps
- Geolocation-based crime tracking
- Email and SMS notifications
- Advanced analytics dashboard
- Multi-agency collaboration support

---

## 👨‍💻 Author

**Pankaj Dumka**

B.Tech (Computer Science & Engineering)

Full Stack Developer | AWS & Cloud Enthusiast

---

## 📜 License

This project is developed for educational and research purposes.
