import React, { createContext, useState } from 'react';

export const LocationContext = createContext();

export const LocationProvider = ({ children }) => {
  const [location, setLocation] = useState(null);

  const getCurrentLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        alert("Geolocation is not supported by your browser");
        reject("Not Supported");
      } else {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const loc = { 
              lat: position.coords.latitude, 
              lng: position.coords.longitude 
            };
            setLocation(loc);
            resolve(loc);
          },
          (error) => {
            alert("Unable to retrieve location");
            reject(error);
          }
        );
      }
    });
  };

  return (
    <LocationContext.Provider value={{ location, getCurrentLocation }}>
      {children}
    </LocationContext.Provider>
  );
};