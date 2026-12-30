# Roshani Technologies – Official Website

**Engineering Ideas Into Reality.**

A modern, responsive website developed for **Roshani Technologies Pvt. Ltd.**, designed to showcase the company's engineering training programmes, technical services, design capabilities and professional offerings.

The website provides visitors with an organised platform to explore courses, understand services, view project demonstrations and connect with the company.

## 🌐 Live Website

https://roshani-vert.vercel.app/

## ✨ Features

- **Modern Landing Page:** Professional homepage with an engaging hero section and company introduction.
- **Course Catalogue:** Organised collection of ten technical courses across Architecture, Civil and BIM, and Mechanical and Product Design.
- **Course Discovery:** Search and category-based course browsing.
- **Engineering Services:** Overview of software solutions, corporate training, technical consultancy and design services.
- **Project Showcase:** Demonstrations of architectural modelling, structural modelling, BIM workflows and mechanical product design.
- **Training Methodology:** Four-stage learning approach – Understand, Practise, Apply and Review.
- **Corporate Enquiries:** Dedicated enquiry form for corporate training requirements.
- **Contact Section:** Provides ways for visitors to connect with the company.
- **Responsive Interface:** Designed to provide a consistent experience across desktop, tablet and mobile devices.
- **Interactive UI:** Smooth animations, visual elements and intuitive navigation.

## 📚 Courses Available

The website features the following training programmes:

### Architecture, Civil and BIM
1. Autodesk AutoCAD
2. Revit Architecture / Structure / MEP
3. Trimble Tekla Structures
4. Trimble SketchUp Pro
5. Rhinoceros (Rhino 3D)
6. Grasshopper

### Mechanical and Product Design
7. CATIA
8. Autodesk Inventor Professional
9. Programming with iLogic
10. Autodesk Fusion 360

## 🛠️ Technologies Used

The project uses the following technologies and tools:

- **Frontend:** React.js
- **Build Tool:** Vite
- **Styling:** Tailwind CSS
- **Routing:** React Router
- **Animations:** Framer Motion
- **Icons:** Lucide React
- **Version Control:** Git and GitHub
- **Deployment:** Vercel

*Note: Confirm the actual dependencies in `package.json` before treating this list as the final technology stack.*

## 📂 Project Structure

A typical project structure:

```text
Roshani/
│
├── public/
│   └── assets/
│
├── src/
│   ├── assets/
│   ├── components/
│   ├── pages/
│   ├── sections/
│   ├── styles/
│   ├── App.jsx
│   └── main.jsx
│
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
└── README.md
```

*The structure above is illustrative. Update it to match the actual repository.*

## 🚀 Getting Started

Follow these steps to run the project locally.

### 1. Clone the Repository

```bash
git clone https://github.com/Rudy2312/Roshani.git
```

### 2. Navigate to the Project Directory

```bash
cd Roshani
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npm run dev
```

### 5. Open in Browser

Visit the local URL displayed in your terminal, usually:

```text
http://localhost:5173
```

## 📦 Production Build

To create an optimised production build:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

## ☁️ Deployment

The website is deployed using **Vercel**.

The deployment workflow can be connected to GitHub so that updates pushed to the configured branch can trigger new deployments.

### Security rollout

1. Set the server-only variables `RATE_LIMIT_REDIS_URL` and `RATE_LIMIT_REDIS_TOKEN` in Vercel before deploying. Use an HTTPS Redis REST endpoint that supports EVAL, INCR, PEXPIRE and PTTL. Each environment needs an isolated database or instance. Protected endpoints return HTTP 503 when the counter service is unavailable.
2. Use a preview with a staging Supabase project and a Google callback URL registered for that preview. Run `npm test` locally. It builds the static site, then runs API and foundation tests. `npm start` builds and serves the public files from `dist`.
3. Verify Google sign-in with disposable accounts. An existing member signs in with their password and selects **Connect Google** on the homepage within ten minutes. A Google-only member with an older account can first use **Forgot password** and the email recovery code. Confirm that the staging mailbox receives the code. Google identities are stored in the canonical versioned user records, so no email-based backfill is needed.
4. Check an admin demotion with a second browser session. View the homepage, community pages, a certificate, and authenticated dashboard file previews. Review the browser console for report-only CSP violations. The dashboard currently uses inline bootstrap scripts and the community uses inline event handlers.
5. Verify headers on the preview responses and rate-limit behavior across instances before promoting the preview. Tighten the remaining report-only directives after the corresponding inline dependencies have been removed.


## 🎯 Project Objectives

- Develop a professional online presence for Roshani Technologies.
- Present engineering courses and services in an organised manner.
- Improve accessibility of company information for students and professionals.
- Provide an intuitive browsing and enquiry experience.
- Create a responsive and visually consistent website.

## 🔮 Future Enhancements

- Admin dashboard for managing website content.
- Database integration for course and enquiry management.
- Student registration and authentication.
- Online course and batch management.
- Automated enquiry notifications.
- Additional learning resources and student portal functionality.

*These are potential future improvements and are not represented as currently implemented features.*

## 👨‍💻 Development

Developed as part of an internship project at **Roshani Technologies Pvt. Ltd.**

**Project:** Roshani Technologies Website  
**Category:** Web Development  
**Deployment:** Vercel  
**Repository:** GitHub

---

⭐ *Designed to connect engineering knowledge, technology and innovation.*
