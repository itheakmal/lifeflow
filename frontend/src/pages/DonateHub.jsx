import React from 'react';
import { Link } from 'react-router-dom';

const DonateHub = () => {
  const categories = [
    { 
      title: "Organ Donation", 
      desc: "Donate Kidneys, Liver, Lungs, Heart", 
      icon: "❤️", 
      link: "/donate/organ",
      color: "#e74c3c"
    },
    { 
      title: "Medical Equipment", 
      desc: "Wheelchairs, Oxygen, Beds", 
      icon: "♿", 
      link: "/donate/equipment",
      color: "#3498db"
    },
    { 
      title: "Medicines", 
      desc: "Non-expired meds (Barcode Scan)", 
      icon: "💊", 
      link: "/donate/medicine", 
      color: "#f1c40f"
    },
    { 
      title: "Blood & Plasma", 
      desc: "Save lives by donating blood", 
      icon: "🩸", 
      link: "/donate/blood", 
      color: "#c0392b"
    },
 

{
  title: "Charity & Zakat",
  desc: "Fund patient treatments",
  icon: "🤝",
  link: "/donate/fund", 
  color: "#2ecc71"
},
    {
      title: "Tissue & Eyes",
      desc: "Cornea and Skin donation",
      icon: "👁️",
      link: "/donate/tissue",
      color: "#9b59b6"
    }
  ];

  return (
    <div className="container">
      <div style={{ textAlign: 'center', margin: '2rem 0' }}>
        <h2 style={{ fontSize: '2rem', color: '#0056b3' }}>Make a Donation</h2>
        <p style={{ color: '#666' }}>Select a category below to proceed.</p>
      </div>
      
      <div className="grid-layout">
        {categories.map((cat, index) => (
          <Link to={cat.link} key={index} className="card-link">
            <div className="card">
              <span className="card-icon" style={{ color: cat.color }}>{cat.icon}</span>
              <h3>{cat.title}</h3>
              <p>{cat.desc}</p>
              <button className="btn btn-primary" style={{ marginTop: 'auto' }}>
                Select
              </button>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default DonateHub;