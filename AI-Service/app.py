from flask import Flask, request, jsonify
from functools import wraps
from utils.predictor import predict_disease, get_valid_symptoms, get_valid_diseases,predict_symptoms_from_vitals
import os
from dotenv import load_dotenv

# Load .env file
load_dotenv()

app = Flask(__name__)

# Secret API key for backend authentication (change this to something secure)
API_SECRET_KEY = os.getenv("AI_API_KEY", "gramayu_backend_secret_2026")

# Middleware: Authentication check
def require_api_key(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        api_key = request.headers.get("X-API-Key")
        
        if not api_key:
            return jsonify({
                "success": False,
                "error": "Missing X-API-Key header"
            }), 401
        
        if api_key != API_SECRET_KEY:
            return jsonify({
                "success": False,
                "error": "Invalid API Key"
            }), 403
        
        return f(*args, **kwargs)
    return decorated_function


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Welcome to the Disease Prediction AI Service",
        "endpoints": {
            "POST /predict": "Predict disease from symptoms",            "POST /predict-symptoms": "Predict symptoms from vitals",            "GET /symptoms": "Get list of valid symptoms",
            "GET /Diseases": "Get list of diseases the model can predict"
        },
        "note": "All endpoints require X-API-Key header"
    })


@app.route("/symptoms", methods=["GET"])
@require_api_key
def get_symptoms():
    """Get all valid symptoms that the model recognizes"""
    try:
        symptoms = get_valid_symptoms()
        return jsonify({
            "success": True,
            "total_symptoms": len(symptoms),
            "symptoms": symptoms
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route("/diseases", methods=["GET"])
@require_api_key
def get_diseases():
    """Get all diseases the model can predict"""
    try:
        diseases = get_valid_diseases()
        return jsonify({
            "success": True,
            "total_diseases": len(diseases),
            "diseases": diseases
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route("/predict", methods=["POST"])
@require_api_key
def predict():
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "success": False,
                "error": "No input data provided"
            }), 400

        symptoms = data.get("symptoms")

        if not symptoms:
            return jsonify({
                "success": False,
                "error": "Symptoms field is required"
            }), 400

        if not isinstance(symptoms, list):
            return jsonify({
                "success": False,
                "error": "Symptoms must be a list of strings"
            }), 400

        if len(symptoms) == 0:
            return jsonify({
                "success": False,
                "error": "Symptoms list cannot be empty"
            }), 400

        result = predict_disease(symptoms)

        if "error" in result:
            return jsonify({
                "success": False,
                "data": result
            }), 400

        return jsonify({
            "success": True,
            "data": result
        })

    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


@app.route("/predict-symptoms", methods=["POST"])
@require_api_key
def predict_symptoms():
    """Predict symptoms based on vitals readings"""
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "success": False,
                "error": "No input data provided"
            }), 400

        vitals = data.get("vitals")

        if not vitals:
            return jsonify({
                "success": False,
                "error": "Vitals field is required"
            }), 400

        if not isinstance(vitals, dict):
            return jsonify({
                "success": False,
                "error": "Vitals must be an object with temperature, spo2, heartRate, etc."
            }), 400

        result = predict_symptoms_from_vitals(vitals)

        if "error" in result:
            return jsonify({
                "success": False,
                "data": result
            }), 400

        return jsonify({
            "success": True,
            "data": result
        })

    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


if __name__ == "__main__":
    print("✅ AI Service starting on http://localhost:5000")
    print(f"📌 API Key required: {API_SECRET_KEY}")
    app.run(port=5000, debug=True)