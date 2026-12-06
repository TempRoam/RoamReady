import Link from "next/link";
import ProfilePicturePicker from "./ProfilePicturePicker";
import "./profile.css";
export default function profile() {
    return (
        <main>
            <div className="profile-row">
            <div className="profile-navbar">
                <div className="profile-background">
                <div className="profile-buttons">
                    <Link href="/">
                        <button type="button" className="button">Home</button>
                    </Link>
                    <Link href="/profile">
                        <button type="button" className="button edit-button" >Edit Profile</button>
                    </Link>
                    <Link href="/view-page">
                        <button type="button" className="button">Public View </button>
                    </Link>
                </div>
                </div>
            </div>
            <div className="profile-page">
                <form className="profile-form">
                    <div className = "profile-container">
                        <div className="profile-picture">
                            <h1>Edit Profile</h1>
                            <ProfilePicturePicker/>
                        </div>
                        <span className = "Name">Name: </span>
                        <input className="profile-input" type="text" placeholder="Enter your name" maxLength={20} required />
                        <small className = "character-limit">0/20</small>
                        <span className = "UserName">Username: </span>  
                        <input className="profile-input" type="text" placeholder="Enter your username" maxLength={20} required />
                        <small className = "character-limit">0/20</small>
                        <span className = "AboutYou">About you: </span>  
                        <textarea className="BigText" placeholder="Enter your bio" maxLength={150} />
                        <small className = "character-limit">0/150</small>
                        <button type="submit" className="buttonSave">Save</button>
                    </div>
                </form>
            </div>
            </div>
        </main>
    )
}
