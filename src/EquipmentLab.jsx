import { useEffect, useRef } from 'react';
import { mountLab } from './labViewer.js';
import './labViewer.css';

export default function EquipmentLab() {
  const container = useRef(null);
  useEffect(() => mountLab(container.current), []);
  return <section className="section" id="equipment" aria-label="Explore the hardware" ref={container} />;
}
