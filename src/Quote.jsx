import { useState } from "react";
import "./quote.css";

const services = [
  ["Wi-Fi & fibre", "Wi-Fi or fibre installation", "How many rooms need coverage?", "The number of rooms and any weak spots help me plan access points and cabling.", "/wifi-installation.html", "Installation guide"],
  ["CCTV", "CCTV installation", "Which areas need coverage?", "Mention entrances, outdoor areas and how many days of footage you need to keep.", "/cctv-installation.html", "CCTV guide"],
  ["Website", "a business website", "What should customers do online?", "Tell me what you sell and whether visitors should call, book or request a quote.", "/netash-studio.html", "Explore NETASH Studio"],
  ["Portfolio", "a personal portfolio", "What work do you want to show?", "Share your profession and the projects you want people to see first.", "/netash-studio.html", "Explore NETASH Studio"],
  ["Network support", "network troubleshooting", "Where does the connection drop?", "Mention the devices affected and whether it happens on Wi-Fi, cable or both.", "/speed-test.html", "Check your speed"],
  ["ICT advice", "an ICT consultation", "What are you planning?", "Tell me how many people use the network and what needs to change.", "/network-consultation.html", "Consultation guide"],
];

export default function Quote({ chat, email }) {
  const [chosen, choose] = useState(0);
  const [town, setTown] = useState("");
  const [, service, question, tip, href, guide] = services[chosen];
  const place = town.trim().replace(/\s+/g, " ");
  const body = encodeURIComponent("Hi Edwin, could I get a quote for " + service +
    (place ? " in " + place : "") + "?");
  return (
    <div className="nq">
      <div>
        <h3 id="nq-title">What do you need?</h3>
        <div className="nq-options" role="group" aria-labelledby="nq-title">
          {services.map(([name], i) => (
            <button type="button" key={name} aria-pressed={chosen === i}
              onClick={() => choose(i)}>{name}<span aria-hidden="true">{chosen === i ? "✓" : "○"}</span></button>
          ))}
        </div>
        <label>Town or area <span>(optional)</span>
          <input type="text" maxLength={60} autoComplete="off" placeholder="e.g. Kisumu"
            value={town} onChange={e => setTown(e.target.value)} />
        </label>
      </div>
      <div className="nq-detail">
        <div aria-live="polite" aria-atomic="true">
          <small>{services[chosen][0]}</small>
          <h3>{question}</h3>
          <p>{tip}</p>
          <a className="nq-guide" href={href}>{guide} →</a>
        </div>
        <div className="nq-send">
          <a className="primary" href={chat + "?text=" + body} target="_blank" rel="noopener noreferrer">Request via WhatsApp ↗</a>
          <a className="plain" href={"mailto:" + email + "?subject=NETASH%20quote&body=" + body}>Email instead</a>
        </div>
        <p className="nq-note">Review and edit your message before sending.</p>
      </div>
    </div>
  );
}
