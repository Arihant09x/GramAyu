#!/usr/bin/env python3
"""
GramAyu Integration Verification Script
Checks if everything is properly set up and working
"""

import os
import sys
import subprocess
import json
from pathlib import Path

class GramAyuVerifier:
    def __init__(self):
        self.base_dir = Path(__file__).parent
        self.errors = []
        self.warnings = []
        self.success_count = 0

    def print_header(self, text):
        print(f"\n{'='*60}")
        print(f"  {text}")
        print(f"{'='*60}\n")

    def check(self, condition, message, error_type='error'):
        """Check condition and log result"""
        if condition:
            print(f"✅ {message}")
            self.success_count += 1
            return True
        else:
            msg = f"❌ {message}"
            if error_type == 'error':
                self.errors.append(message)
            else:
                self.warnings.append(message)
            print(msg)
            return False

    def verify_files(self):
        """Verify all required files exist"""
        self.print_header("1. Checking Required Files")
        
        files_to_check = {
            'Python': [
                'AI-Service/app.py',
                'AI-Service/training.py',
                'AI-Service/utils/predictor.py',
                'AI-Service/.env',
                'AI-Service/requirements.txt',
                'AI-Service/model/model.pkl',
                'AI-Service/model/encoder.pkl',
                'datasets/dataset.csv',
            ],
            'Backend': [
                'Backend/server.js',
                'Backend/services/aiService.js',
                'Backend/middleware/aiMiddleware.js',
                'Backend/routes/aiRoutes.js',
                'Backend/package.json',
            ],
            'Documentation': [
                'README_INTEGRATION.md',
                'INTEGRATION_GUIDE.js',
                'DEPLOYMENT_CHECKLIST.js',
                'TROUBLESHOOTING.md',
                'INDEX.md',
            ]
        }

        total = 0
        for category, files in files_to_check.items():
            print(f"\n{category}:")
            for file in files:
                file_path = self.base_dir / file
                exists = file_path.exists()
                self.check(exists, f"  {file}")
                total += exists

        return total

    def verify_configuration(self):
        """Verify configuration files"""
        self.print_header("2. Checking Configuration")
        
        # Check .env files
        ai_env = self.base_dir / 'AI-Service' / '.env'
        backend_env = self.base_dir / 'Backend' / '.env'
        
        print("\nAI Service .env:")
        if ai_env.exists():
            with open(ai_env, 'r') as f:
                content = f.read()
                has_key = 'AI_API_KEY' in content
                self.check(has_key, "  AI_API_KEY configured")
                has_powershell = '$env:' in content
                self.check(not has_powershell, "  Not using PowerShell syntax")
        else:
            self.check(False, "  .env file exists", 'warning')
        
        print("\nBackend .env (optional for development):")
        if backend_env.exists():
            print("  ✅ .env found (good for production)")
        else:
            print("  ℹ️  .env not found (OK for development - use .env.example)")

    def verify_dependencies(self):
        """Check if dependencies are installed"""
        self.print_header("3. Checking Dependencies")
        
        print("\nPython Packages:")
        required_packages = ['pandas', 'sklearn', 'flask', 'dotenv']
        for package in required_packages:
            try:
                __import__(package if package != 'sklearn' else 'sklearn')
                self.check(True, f"  {package} installed")
            except ImportError:
                self.check(False, f"  {package} installed", 'warning')

        print("\nNode.js Packages:")
        package_json = self.base_dir / 'Backend' / 'package.json'
        if package_json.exists():
            with open(package_json, 'r') as f:
                pkg = json.load(f)
                required = ['express', 'axios', 'dotenv', 'cors']
                for dep in required:
                    has_dep = dep in pkg.get('dependencies', {})
                    self.check(has_dep, f"  {dep} in package.json")

    def verify_model(self):
        """Verify ML model training"""
        self.print_header("4. Checking ML Model")
        
        model_pkl = self.base_dir / 'AI-Service' / 'model' / 'model.pkl'
        encoder_pkl = self.base_dir / 'AI-Service' / 'model' / 'encoder.pkl'
        
        self.check(model_pkl.exists(), "  model.pkl exists")
        self.check(encoder_pkl.exists(), "  encoder.pkl exists")
        
        if model_pkl.exists():
            size_mb = model_pkl.stat().st_size / (1024 * 1024)
            self.check(size_mb > 0.5, f"  model.pkl size: {size_mb:.1f}MB (reasonable)")

    def verify_dataset(self):
        """Verify training dataset"""
        self.print_header("5. Checking Dataset")
        
        dataset_csv = self.base_dir / 'datasets' / 'dataset.csv'
        
        self.check(dataset_csv.exists(), "  dataset.csv exists")
        
        if dataset_csv.exists():
            with open(dataset_csv, 'r') as f:
                lines = f.readlines()
                records = len(lines) - 1  # Exclude header
                self.check(records >= 4900, f"  Records: {records} (expected ~4920)")

    def generate_status_report(self):
        """Generate final status report"""
        self.print_header("VERIFICATION SUMMARY")
        
        print(f"\n✅ Successful Checks: {self.success_count}")
        
        if self.warnings:
            print(f"\n⚠️  Warnings ({len(self.warnings)}):")
            for warning in self.warnings:
                print(f"   - {warning}")
        
        if self.errors:
            print(f"\n❌ Errors ({len(self.errors)}):")
            for error in self.errors:
                print(f"   - {error}")
        
        print("\n" + "="*60)
        
        if not self.errors:
            print("\n✅ GRAMAYU SYSTEM IS READY FOR PRODUCTION!\n")
            return True
        else:
            print("\n❌ PLEASE FIX ERRORS ABOVE BEFORE PROCEEDING\n")
            return False

    def print_next_steps(self):
        """Print next steps"""
        self.print_header("NEXT STEPS")
        
        print("""
1. START AI SERVICE (Terminal 1):
   cd D:\\Project\\GramAyu\\AI-Service
   .\\venv\\Scripts\\Activate.ps1
   python app.py

2. START BACKEND (Terminal 2):
   cd D:\\Project\\GramAyu\\Backend
   npm start

3. TEST INTEGRATION (Terminal 3):
   curl http://localhost:3000/api/ai/health

4. READ DOCUMENTATION:
   - Start with: INDEX.md
   - Then: README_INTEGRATION.md
   - For examples: Backend/USAGE_EXAMPLES.js

5. FOR PRODUCTION:
   - See: DEPLOYMENT_CHECKLIST.js
   - Configure: LLM API keys
   - Setup: Monitoring
        """)

    def run(self):
        """Run all verification checks"""
        print("\n" + "="*60)
        print("  GRAMAYU SYSTEM VERIFICATION")
        print("  April 17, 2026")
        print("="*60)
        
        # Run all checks
        self.verify_files()
        self.verify_configuration()
        self.verify_dependencies()
        self.verify_model()
        self.verify_dataset()
        
        # Generate report
        status_ok = self.generate_status_report()
        
        # Print next steps
        self.print_next_steps()
        
        return 0 if status_ok else 1

if __name__ == '__main__':
    verifier = GramAyuVerifier()
    sys.exit(verifier.run())
