from flask import Flask, jsonify, request, send_from_directory, abort, send_file
from flask_mail import Message, Mail
from flask_cors import CORS
from pymongo import MongoClient
from dotenv import load_dotenv
import boto3
import os
import base64
import string
import random
from werkzeug.utils import secure_filename
from decimal import Decimal, ROUND_HALF_UP #used for calculating tax and avoiding fp
from datetime import date
from bson.decimal128 import Decimal128 #conv decimal to bson decimal128

#import custom functions for report generation
from report_builder import generateSingleCarReport

#for ids
def generate_alphanumeric(length):
    characters = string.ascii_letters + string.digits
    return ''.join(random.choices(characters, k=length))

load_dotenv()

app = Flask(__name__)
CORS(app,origins=[os.getenv("FRONTEND_URL"),os.getenv('ADMIN_URL'),os.getenv("ADMIN_URL2")])

#configure app for gmail
user = os.getenv("GOOGLE_APP_USER")
app.config['MAIL_SERVER'] = 'smtp.gmail.com'
app.config['MAIL_PORT'] = 587 #port for TLS
app.config['MAIL_USE_TLS'] = True
app.config['MAIL_USE_SSL'] = False
app.config['MAIL_USERNAME'] = user
app.config['MAIL_PASSWORD'] = os.getenv("GOOGLE_APP_PSWD")

mail = Mail(app)


AWS_ACCESS_KEY=os.getenv("AWS_ACCESS_KEY")
AWS_SECRET_ACCESS_KEY=os.getenv("AWS_SECRET_ACCESS_KEY")
AWS_REGION=os.getenv("AWS_REGION")
AWS_BUCKET_NAME=os.getenv("AWS_BUCKET_NAME")
AWS_BASE_URL =os.getenv("AWS_BASE_URL")
CLOUDFRONT_PUBLIC_URL = os.getenv("CLOUDFRONT_PUBLIC_URL")
RECIPIENT_EMAIL = os.getenv("RECIPIENT_EMAIL")
DATABASE_NAME = os.getenv("DATABASE_NAME")


session = boto3.Session(
    aws_access_key_id=AWS_ACCESS_KEY,
    aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
    region_name= AWS_REGION
)

sts_client = session.client('s3')

CONNECTION_STRING = os.getenv("CONNECTION_STRING")
client = MongoClient(CONNECTION_STRING)

#databases
db = client[DATABASE_NAME]
collection = db['web-display']
records = db['records']
expenses = db['expenses']
sales = db['sales']

#define sales tax variable
hst= Decimal('0.13')

@app.route("/api/getcar",methods=["GET"])
def get_car_by_id():

    #get the cid and find the specific car with that id
    cid = request.args.get("cid")
    query = {"cid": cid}
    data = collection.find_one(query)

    #if no id exists
    if data is None:
        return {"Message": "ID does not exist."},404

    #manually build the json bc its just easier
    response = {
        "id": str(data["_id"]),
        "name": data.get("cid"),
        "make": data.get("make"),
        "model": data.get("model"),
        "year": data.get("year"),
        "price": data.get("price"),
        "mileage": data.get("mileage"),
        "name": data.get("cid"),
        "fuel_type": data.get("fuel_type"),
        "imgs": data.get("imgs"),
        "num_images": data.get("num_images"),
        "seats": data.get("seats"),
        "transmission": data.get("transmission"),
        "unique_features": data.get("unique_features"),
        "standard_features": data.get("standard_features"),
        "sold" : data.get("sold"),
    }

    return jsonify(response)


@app.route("/api/cars",methods=["GET"])
def get_cars():
    data = list(collection.find({}, {"_id": 0}))
    return jsonify(data)

@app.route("/api/imgs",methods =["GET"])
def get_imgs():
    response = sts_client.get_object(Bucket=AWS_BUCKET_NAME, Key='imgs/1_1.png')

    image_bytes = response['Body'].read()
    #return send_file(io.BytesIO(image_bytes), mimetype='image/jpeg') #returns as file, not needed for react

    b64_string = base64.b64encode(image_bytes).decode('utf-8')

    # Return it wrapped cleanly in a JSON object
    return jsonify({
        "image": b64_string,
        "title": "My Image"
    })

@app.route('/api/markcarassold',methods =["POST"])
def mark_car_as_sold():
    cid = request.form.get("cid")
    licensing = request.form.get("licensing")
    buyer_info = request.form.get("buyer_info")
    date = request.form.get("date")
    buy_price = request.form.get("buy-price")
    query = {"cid": cid}

    data = collection.find_one(query)
    if data is None:
        return {"Message": "Request failed because no car with this ID was found. Verify the ID was entered correctly."}
    if data['sold'] == True:
        return  {"Message": "This car is already marked as sold."}

    update = {
    "$set": { #apparently you need this $set thing for this to work
        "sold": True,
        }
    }
    collection.update_one(query,update,upsert=False) #last param adds this as a new entry to db if the cid didnt exist

    #calculate tax - using industry standard financial libraries
    price = Decimal(str(buy_price))
    tax = price * hst
    tax = tax.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
    price_plus_tax = (price+tax).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

    sales.insert_one({
        "cid" : cid,
        "licensing": licensing,
        "buyer-info": buyer_info,
        "buy_price": Decimal128(price),
        "hst": Decimal128(tax),
        "price+hst": Decimal128(price_plus_tax),
        "date": date,
    })
    return {"Message": "Successfully marked as sold."},201


@app.route('/api/deletecar',methods =["POST"])
def delete_car():
    cid = request.form.get("cid")

    #delete car data on db side - query the correct car with its id and delet
    query = {"cid": cid}
    collection.delete_one(query)

    #delete car images on s4 side - delete the folder
    response = sts_client.list_objects_v2(Bucket=AWS_BUCKET_NAME, Prefix=f"{AWS_BASE_URL}/{cid}/")
    if 'Contents' in response: #if there's actually anything to delete

        # Build the list of file keys to delete
        delete_keys = [{'Key': obj['Key']} for obj in response['Contents']]
        sts_client.delete_objects(Bucket=AWS_BUCKET_NAME,Delete={'Objects': delete_keys})
        return {"Message":"Successful deletion."}, 201
    return {"Message": "Unable to delete - ID does not exist. Verify the ID is correct. "}, 201

@app.route('/api/car',methods  = ["POST"])
def upload_car():

    make = request.form.get("make")
    model = request.form.get("model")
    year = request.form.get("year")
    price = request.form.get("price")
    mileage = request.form.get("mileage")
    seats = request.form.get("seats")
    transmission = request.form.get("transmission")
    fuel_type = request.form.get("fuel_type")
    id = request.form.get("vin") #generate_alphanumeric(20)
    num_images = request.form.get("num_images")
    unique_features = request.form.get("unique_features")
    standard_features = request.form.get("standard_features")
    new_file_path = AWS_BASE_URL+"/"+id+"/"

    if make == None or model == None or year == None or price == None or mileage == None or seats == None or transmission == None or fuel_type == None or id == None or num_images == 0 or unique_features == '' or standard_features == '':
        return {"Message":"Upload failed. At least one of the fields were not filled in. Ensure all fields are filled, at least one photo of the car is provided, and at least one standard feature and one unique feature is checked."}, 201



    collection.insert_one({
        "cid" : id,
        "make": make,
        "model": model,
        "year": year,
        "price": price,
        "mileage": mileage,
        "seats": seats,
        "imgs":CLOUDFRONT_PUBLIC_URL+new_file_path,
        "transmission": transmission,
        "fuel_type": fuel_type,
        "num_images" : num_images,
        "unique_features": unique_features,
        "standard_features": standard_features,
        "sold": False
    })

    records.insert_one({
        "cid" : id,
        "make": make,
        "model": model,
        "year": year,
        "mileage": mileage,
        "sale_price": price,

    })

    #photo upload
    num_files= int(request.form.get('num_files'))
    for i in range(num_files):
        photo = request.files.get('img'+str(i))

        #if photo exists, process it
        if photo and photo.filename:
            filename = secure_filename(photo.filename)
            filename = filename.split(".")[0]
            s3_key = f"{new_file_path}{filename}.webp" #if folder doesn't exist, it will create AWS_BASE_URL as a folder and put the filename in there

            # Upload the file-like object directly
            sts_client.upload_fileobj(
                photo,
                AWS_BUCKET_NAME,
                s3_key,
                ExtraArgs={
                    "ContentType": photo.mimetype
                }
            )

    return {"Message":f"Sucessful upload. "}, 201 #Save the ID of the car: {id}


@app.route('/api/send-email', methods = ['POST'])
def send_email():
    return  {"Message":"Message sent successfully!"}, 201

    print("HELLO?",flush=True)
    user_name = request.form.get("user_name")
    user_email = request.form.get("user_email")
    user_msg = request.form.get("user_msg")
    user_ph = request.form.get("user_ph")
    make = request.form.get("make")
    cid = request.form.get("id")
    model = request.form.get("model")
    year = request.form.get("year")
    reason =request.form.get("reason")
    msg = Message(f"{reason} - {year} {make} {model}",
                  sender=user,
                  recipients=[RECIPIENT_EMAIL])
    msg.body = f"You have received an E-mail from someone on your website regarding the {year} {make} {model} (ID: {cid}):\n"+"Personal Information:\n\n" +f"Full Name: {user_name}\n Email: {user_email}\n Phone Number: {user_ph} \n\n Message: \n"+user_msg
    print(RECIPIENT_EMAIL,flush=True)
    print("msg send successfullly?",flush=True)
    mail.send(msg)
    print("no crashes?",flush=True)
    return  {"Message":"Message sent successfully!"}, 201

@app.route('/api/addmodification',methods =["POST"])
def add_car_modification():
    cid = request.form.get("cid")
    expense = request.form.get("bodywork")
    date = request.form.get("date")
    cost = request.form.get("price")
    vender = request.form.get("vender")

    query = {"cid": cid}

    data = records.find_one(query)
    if data is None:
        return {"Message": "Request failed because no car with this ID was found. Verify the ID was entered correctly."}

    #tax
    cost_decimal = Decimal(cost)
    tax = cost_decimal * hst
    tax = tax.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

    expenses.insert_one({
        "cid" : cid,
        "cost": Decimal128(cost_decimal),
        "hst" : Decimal128(tax),
        "cost+hst": Decimal128(cost_decimal + tax),
        "vender" : vender,
        "expense" : expense,
        "date" : date
    })

    return {"Message": "Successfully added modification"},201

@app.route('/api/generatesinglecarreport',methods =["POST"])
def generate_single_car_report():

    #get the cid from the form and get all expenses under the car id
    cid = request.form.get("cid")
    start_date = date.fromisoformat(request.form.get("start-date"))
    end_date = date.fromisoformat(request.form.get("end-date"))
    query = {"cid": cid}

    #if nothing matches the query, exit
    if(expenses.find_one(query) is None): #if this is none then there is less than one elements that match the query
        return {"Message": "Report generation failed: ID not found in database."},201

    data = expenses.find(query)
    table_data = [["Car ID","Cost","HST","Cost+HST","Vender/Supplier","Work Acquired","Date"]]
    expense_data = []

    cost_,hst_ = Decimal(0),Decimal(0)
    for document in data:
        document['date'] = date.fromisoformat(document['date'])

        #if the date filters arent satisfied, then dont do anything
        if start_date >= document['date'] or end_date <= document['date']:
            continue

        document['cost'] = document['cost'].to_decimal()
        document['cost+hst'] = document['cost+hst'].to_decimal()
        document['hst'] = document['hst'].to_decimal()
        document.pop("_id",None)


        cost_ +=document['cost']
        hst_ +=document['hst']


        build_list = []
        for _,value in document.items():
            build_list.append(value)
        table_data.append(build_list)
        print(document)

    #generate the report
    generateSingleCarReport(table_data,cost_,hst_,hst_+cost_,f"{start_date} to {end_date}")

    try:
        return send_file(
            'C:/Users/koser/Desktop/car_website/report.pdf',
            as_attachment=True,
            download_name="report.pdf"
        )
    except FileNotFoundError:
        abort(404)
    return {"Message": "didnt work"},201

@app.route('/api/generatefullreport',methods =["POST"])
def generate_full_report():

    #get the cid from the form and get all expenses under the car id
    start_date = date.fromisoformat(request.form.get("start-date"))
    end_date = date.fromisoformat(request.form.get("end-date"))

    # query = {"cid": cid}

    # #if nothing matches the query, exit
    # if(expenses.find_one(query) is None): #if this is none then there is less than one elements that match the query
    #     return {"Message": "Report generation failed: ID not found in database."},201

    data = expenses.find({}, {"_id": 0})
    table_data = [["Car ID","Cost","HST","Cost+HST","Vender/Supplier","Work Acquired","Date"]]
    expense_data = []

    cost_,hst_ = Decimal(0),Decimal(0)
    for document in data:
        document['date'] = date.fromisoformat(document['date'])

        #if the date filters arent satisfied, then dont do anything
        if start_date > document['date'] or end_date < document['date']:
            continue

        document['cost'] = document['cost'].to_decimal()
        document['cost+hst'] = document['cost+hst'].to_decimal()
        document['hst'] = document['hst'].to_decimal()
        document.pop("_id",None)


        cost_ +=document['cost']
        hst_ +=document['hst']


        build_list = []
        for _,value in document.items():
            build_list.append(value)
        table_data.append(build_list)
        print(document)

    #generate the report
    generateSingleCarReport(table_data,cost_,hst_,hst_+cost_,f"{start_date} to {end_date}")

    try:
        return send_file(
            'C:/Users/koser/Desktop/car_website/report.pdf',
            as_attachment=True,
            download_name="report.pdf"
        )
    except FileNotFoundError:
        abort(404)
    return {"Message": "didnt work"},201

if __name__ == "__main__":
    app.run(debug=True)