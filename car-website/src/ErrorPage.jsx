import Header from "./components/header"
import Footer from "./components/footer"
import {useNavigate } from 'react-router-dom'

export default function ErrorPage(){
    const navigate = useNavigate()
    function home(){
        navigate("/");
    }
    return(
        <>
        <Header></Header>
        <div>
            <center>
            <h1>Page Not Found</h1>
            <p>The page you are looking for does not exist.</p>
            <button style ={{backgroundColor:'#BA013F',color:"#eee",padding:"15px 25px",borderRadius:"10px",border:"none",boxShadow: "0px 4px 10px rgba(0, 0, 0, 0.25)",fontWeight: "bold",fontSize:"20px",cursor: "pointer"}} onClick={home}>Back to Home</button>
            </center>
        </div>
        <div style = {{position:"fixed",bottom:"0",left:"0", width:"100%"}}>
        <Footer></Footer>
        </div>
        </>
    )
}