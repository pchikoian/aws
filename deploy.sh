#!/bin/bash

echo "Creating deployment package for EC2 Auto Shutdown Lambda..."

# Clean up any existing zip file
if [ -f "ec2-auto-shutdown-lambda.zip" ]; then
    echo "Removing existing zip file..."
    rm ec2-auto-shutdown-lambda.zip
fi

# Create the zip file with required files
echo "Zipping files..."
zip -r ec2-auto-shutdown-lambda.zip index.js package.json

echo "Deployment package created: ec2-auto-shutdown-lambda.zip"
echo "Files included:"
unzip -l ec2-auto-shutdown-lambda.zip

echo ""
echo "Next steps:"
echo "1. Upload ec2-auto-shutdown-lambda.zip to AWS Lambda"
echo "2. Set runtime to Node.js 18.x or later"
echo "3. Apply the IAM policy from iam-policy.json to your Lambda execution role"
echo "4. Set up CloudWatch Events rule to trigger the function regularly"
