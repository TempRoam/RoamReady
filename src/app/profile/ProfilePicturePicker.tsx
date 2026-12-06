"use client";

import { useState } from "react";

export default function ProfilePicturePicker() {
    const [profilePic, setProfilePic] = useState(
        "/images/ProfilePicture.jpg"
    );

    return (
        <>
            <img src={profilePic} alt="Profile Picture" id="profilePic" />

            <input
                type="file"
                name="profilePicture"
                id="profilePicture"
                accept="image/*"
                onChange={(e) => {
                    const file = e.currentTarget.files?.[0];
                    if (!file) return;

                    const reader = new FileReader();
                    reader.onload = () => {
                        if (typeof reader.result === "string") {
                            setProfilePic(reader.result);
                        }
                    };
                    reader.readAsDataURL(file);
                }}
            />
        </>
    );
}