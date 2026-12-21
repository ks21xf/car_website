import { useLoaderData, useNavigate } from 'react-router-dom'
import mileage from './assets/mileage.svg';
import gas_station from './assets/gas_station.svg';
import person from './assets/person.svg';
import transmission from './assets/transmission.svg';
import { useEffect, useState } from 'react';
import "./styles/car.css";
import Header from './components/header.jsx'
import Footer from './components/footer.jsx'

export default function Car(){
    const emailRegex = /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|.(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
    const pnRegex = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/
    const car_data = useLoaderData()
    const [imgCounter,setImgCounter] = useState(0)
    const [prevImgCounter,setPrevImgCounter] = useState(0)

    const navigate = useNavigate()

    function returnToCatalogue(){
        navigate("/catalogue");
    }


    function mod(n,m){
        if(n<=-1){
            return m-1
        }else{
            return n%m
        }
    }
    useEffect(()=>{
        console.log(prevImgCounter,imgCounter)
        document.getElementById(prevImgCounter).classList.remove('selected')
        document.getElementById(imgCounter).classList.add('selected')
        setPrevImgCounter(imgCounter)

    },[imgCounter]);


    const [windowWidth, setWindowWidth] = useState(window.innerWidth);

    useEffect(() => {
        const handleResize = () => {
            setWindowWidth(window.innerWidth);
        };

        // Add event listener
        window.addEventListener('resize', handleResize);

        // Clean up the event listener on unmount
        return () => {
            window.removeEventListener('resize', handleResize);
        };

    }, []); // Empty array ensures this runs only on mount and unmount

    const [secondHalf, setSecondHalf] = useState("35vw")
    const [imageHeight,setImageHeight] = useState("450px")
    const [imageWidth,setImageWidth] = useState("600px")
    const [iconSize, setIconSize] = useState("75px")
    const [iconTitle, seticonTitle] = useState("24px")
    const [carTitle, setCarTitle] = useState("24px")
    const [contactFields,setContactFields] = useState("40%")
    const [contactButton, setContactButton] = useState("10vw")
    const [disabledContactButton, setDisabledContactButton] = useState("15vw")
    const [featuresLength,setFeaturesLength] = useState("50%")

    useEffect(()=>{
        if(windowWidth>1000) {
            setSecondHalf("35vw")
            setImageHeight("450px")
            setImageWidth("600px")
            setIconSize("75px")
            seticonTitle("24px")
            setCarTitle("48px")
            setContactFields("40%")
            setContactButton("10vw")
            setFeaturesLength("50%")
            setDisabledContactButton("15vw")
        }else if(windowWidth>=600){
            setSecondHalf("60vw")
            setImageHeight("375px")
            setImageWidth("500px")
            setIconSize("65px")
            seticonTitle("20px")
            setCarTitle("42px")
            setContactFields("60%")
            setContactButton("20vw")
            setFeaturesLength("50%")
            setDisabledContactButton("25vw")

        }else if (windowWidth <600 && windowWidth>500){
            console.log("hmmm")
            console.log(windowWidth)
            setSecondHalf("80vw")
            setImageHeight("300px")
            setImageWidth("400px")
            setIconSize("80px")
            seticonTitle("18px")
            setCarTitle("36px")
            setContactFields("80%")
            setContactButton("30vw")
            setFeaturesLength("100%")
            setDisabledContactButton("30vw")
        }else if(windowWidth<=400){
            setSecondHalf("80vw")
            setImageHeight("225px")
            setImageWidth("300px")
            setIconSize("40px")
            seticonTitle("16px")
            setCarTitle("30px")
            setContactFields("100%")
            setContactButton("40vw")
            setFeaturesLength("100%")
            setDisabledContactButton("50vw")

        }

    },[windowWidth]);

    function populatePaginationDots(){
        var ele = []
        for(var v=0;v<car_data.num_images;v++){
            ele.push(<button style = {{cursor:"pointer"}} className='dots' id = {v} onClick={(e)=>{
                setImgCounter(Number(e.target.id))
                e.target.classList.add('selected')
            }}><span></span></button>)
        }
        return ele
    }

    function showContactForm(){
        const contactForm = document.getElementById("contact-form")
        if (contactForm) contactForm.style.display = "block"
    }

    async function submitContactForm(event){
        event.preventDefault();
        const [name,email,msg,phone] = [document.getElementById("user_name"),document.getElementById("user_email"),document.getElementById("user_msg"),document.getElementById("user_pn")]
        const formData = new FormData()

        //input sanitization
        if(name.value =='' || email.value == '' || msg.value == '' || phone.value == ''){
            document.getElementById("result").style.color = "red"
            document.getElementById("result").textContent = "Ensure all fields are filled."
            return;
        }
        if(emailRegex.test(email.value)==false){
            document.getElementById("result").style.color = "red"
            document.getElementById("result").textContent = "Please ensure email is formatted correctly."
            return;
        }

        if(pnRegex.test(phone.value)== false){
            document.getElementById("result").style.color = "red"
            document.getElementById("result").textContent = "Please ensure your phone number is valid."
            return;
        }


        formData.append('user_name',name.value)
        formData.append('user_email',email.value)
        formData.append("user_ph",phone.value)
        formData.append('user_msg',msg.value)
        formData.append("make",car_data.make)
        formData.append("model",car_data.model)
        formData.append("year",car_data.year)
        formData.append("id",car_data.id)
        formData.append("reason", "Interest in Vehicle")

        document.getElementById("result").style.color = "black"
        document.getElementById("result").textContent = "sending message..."

        try {
            // Send a POST request to Flask
            const response = await fetch( "http://localhost:5000/api/send-email",
                {   method: "POST",
                    body: formData,
                });

            const data = await response.json();
            document.getElementById("result").textContent = data.Message;
            if (!response.ok) throw new Error("Message did not send. Try again later.");
        } catch (error) {
            console.log(error)
            document.getElementById("result").textContent =error.message;
        }

    }

    return(
        <div style = {{position:"relative"}}>
        <Header></Header>
        <button className ={{contactButton}}style={{position:"absolute", cursor:"pointer"}} onClick = {returnToCatalogue}>⇐ Back</button>
        <br></br>
        <br></br>
        <div style = {{display: "flex",justifyContent: "space-around",flexWrap:"wrap"}}>
            <div>
                <div id = "card-container" style ={{display: "flex", flexDirection: "column", justifyItems: "center", margin: "5px 0px",  boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.25)', position: "relative"}}>
                    <div style ={{ width: imageWidth, height: imageHeight }} id ="img-container">
                        <img style ={{width: "100%", height: "100%"}} src = {car_data.imgs+imgCounter+".jpg"}></img>
                    </div>
                    <button className = 'carousel-buttons prev'onClick = {()=>{setImgCounter(mod(imgCounter-1,car_data.num_images))}} >&larr;</button>
                    <button className='carousel-buttons next' onClick = {()=>{setImgCounter(mod(imgCounter+1,car_data.num_images));}}>&rarr;</button>
                </div>
                <div id = "pagination-dots-div" style = {{height: "10px", display: "flex", flexDirection: "row",justifyContent: "center", justifyItems: "center", gap:"2px"}}>
                    {car_data ? populatePaginationDots(): <p>loading...</p>}
                </div>
                <div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <div className="imgs-below-photo-cont">
                            <img style={{ width: iconSize, height: iconSize }} src={mileage} />
                            <center>
                                <span style={{ fontSize: iconTitle, color: "grey", fontWeight: "bolder" }}>
                                    <i>{car_data.mileage}km</i>
                                </span>
                            </center>
                        </div>

                        <div className="imgs-below-photo-cont">
                            <img style={{ width: iconSize, height: iconSize }} src={transmission} />
                            <center>
                                <span style={{ fontSize: iconTitle, color: "grey", fontWeight: "bolder" }}>
                                    <i>{String(car_data.transmission)}</i>
                                </span>
                            </center>
                        </div>

                        <div className="imgs-below-photo-cont">
                            <img style={{ width: iconSize, height: iconSize }} src={person} />
                            <center>
                                <span style={{ fontSize: iconTitle, color: "grey", fontWeight: "bolder" }}>
                                    <i>{car_data.seats} seats</i>
                                </span>
                            </center>
                        </div>

                        <div className="imgs-below-photo-cont">
                            <img style={{ width: iconSize, height: iconSize }} src={gas_station} />
                            <center>
                                <span style={{ fontSize: iconTitle, color: "grey", fontWeight: "bolder" }}>
                                    <i>{String(car_data.fuel_type)}</i>
                                </span>
                            </center>
                        </div>
                    </div>
                </div>
            </div>
            <div style ={{display: "flex", flexDirection: "column"}}>
                <div id = "card-container" style ={{display: "flex", width: "inherit",flexDirection: "column", justifyItems: "center", margin: "0px 15px", padding: "0px 15px",  boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.25)'}}>
                    <h1 style ={{fontSize:carTitle, marginBottom:"0",borderBottom:"0"}}>{car_data.year} {car_data.make} {car_data.model}</h1>
                    <i><h2 style ={{color:"grey",marginTop:"0", fontSize: (Number(carTitle.slice(0,-2))*.55)+"px"}}>${car_data.price+".00"}</h2></i>
                    {car_data.sold ? <button style = {{width:disabledContactButton}} className = "contact-button-disabled" disabled>This Vehicle has Already Sold</button> : <button style = {{width:contactButton}} className = "contact-button" id ="contact-form-button" onClick = {showContactForm}>Contact Us</button> }
                <br></br>
                </div>
                <div id = "contact-form" style = {{display:"none", width:"inherit"}}>
                <br></br>
                <div style = {{ width: "inherit",display:"flex" ,flexDirection: "column", justifyItems: "center", margin: "0px 15px", padding: "0px 15px",  boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.25)'}}>
                    <div style ={{display: "flex", flexDirection:"column", width:"inherit"}}>
                        <h1 style = {{fontSize: (Number(carTitle.slice(0,-2))*.8)+"px"}}>Contact Form</h1>
                        <form id = "form" style = {{ width:secondHalf}}>
                            <div style = {{display:"flex",flexWrap:"wrap", gap:"1%",width:"100%"}}>
                                <div style = {{display:"flex", flexDirection:"column", width:contactFields}}>
                                    <label htmlFor="name">First & Last Name:</label>
                                    <input className = "contact-form-input" type="user_name" id="user_name" name="user_name" required/>
                                </div>
                                <br></br>
                                <div style = {{display:"flex", flexDirection:"column", width:contactFields}}>
                                    <label htmlFor="email">Email:</label>
                                    <input className = "contact-form-input" type="user_email" id="user_email" name="user_email" required/>
                                </div>
                                <br></br>
                                <div style = {{display:"flex", flexDirection:"column", width:contactFields}}>
                                    <label htmlFor="email">Phone Number:</label>
                                    <input className = "contact-form-input" type="phone" id="user_pn" name="user_pn" required/>
                                </div>
                                <br></br>
                                <div style = {{display:"flex", flexDirection:"column", width:"82%"}}>
                                    <label htmlFor="message">Message:</label>
                                    <textarea style ={{resize:"none"}} id="user_msg" name="user_msg" rows="5" required defaultValue = {"Hi! I'm interested in your "+car_data.year+ " "+ car_data.make+ " "+ car_data.model + ". Is it still available?"}></textarea><br></br>
                                </div>
                            </div>
                            <button style = {{padding:"5px 10px"}} onClick ={submitContactForm}>Send Message</button>
                            <p id = "result"></p>
                        </form>
                    </div>
                </div>
                </div>
                <br></br>

                <div style ={{ width: "inherit",display: "flex", flexDirection: "column", justifyItems: "center", margin: "0px 15px", padding: "0px 15px",  boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.25)'}}>
                    This Vehicle will be Safety Certified.<br></br>
                    Please contact for Carfax Report.
                </div>
                <br></br>
                <div id = "card-container" style ={{ width: "inherit",display: "flex", flexDirection: "column", justifyItems: "center", margin: "0px 15px", padding: "0px 15px",  boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.25)'}}>
                    <h2>Unique Features</h2>
                    <ul style ={{display:"flex", flexWrap:"wrap", justifyContent:"space-between"}}>
                        {car_data.unique_features.split(",").map((item, index) => (
                            <li style = {{width:featuresLength}} key={index}>{item}</li>
                        ))}
                    </ul>
                </div>
                <br></br>
                <div id = "card-container" style ={{ width: "inherit",display: "flex", flexDirection: "column", justifyItems: "center", margin: "0px 15px", padding: "0px 15px",  boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.25)'}}>
                    <h2>Standard Features</h2>
                    <ul style ={{display:"flex", flexWrap:"wrap", justifyContent:"space-between"}}>
                        {car_data.standard_features.split(",").map((item, index) => (
                            <li style = {{width:featuresLength}} key={index}>{item}</li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
        <br></br>
        <Footer></Footer>
        </div>
    )
}
