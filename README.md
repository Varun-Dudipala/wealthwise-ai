# WealthWise AI

A modern, AI-powered financial companion.

## Project Setup

This project uses a React frontend (Next.js) and a Python (FastAPI) backend.
**Note:** Dependencies have been removed to reduce project size. You must install them before running.

### 1. Prerequisites
- Node.js & npm
- Python 3.10+

### 2. Backend Setup
Navigate to the `backend` directory:
```bash
cd backend
```

Create a virtual environment and activate it:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

Install dependencies:
```bash
pip install -r requirements.txt
```

Set up environment variables:
The `backend/.env.example` file contains the necessary variables.
```bash
cp .env.example .env
```
**Important:** You will need to add your own `OPENAI_API_KEY` to the `.env` file.

Run the backend server:
```bash
uvicorn main:app --reload
```

### 3. Frontend Setup
Navigate to the `frontend` directory:
```bash
cd frontend
```

Install dependencies:
```bash
npm install
```

Set up environment variables:
The `frontend/.env.example` file contains the default config.
```bash
cp .env.example .env.local
```

Run the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.
