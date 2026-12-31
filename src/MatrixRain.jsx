import React from 'react'

// Fixed sequences avoid reshuffling the illustration on each render.
const glyphs='01:<>/{}010110+*#=ABCDEF'
const trails=Array.from({length:36},(_,i)=>{
  const length=10+(i*11)%19
  const text=Array.from({length},(_,j)=>glyphs[(i*13+j*7+j*j+i*j)%glyphs.length]).join('\n')
  return <i key={i} style={{left:(i+.5)*100/36+'%',animationDuration:(8+(i*19)%11)+'s',
    animationDelay:-(i*6.17+3.4)+'s',opacity:.26+(i*7%6)*.072}}><b>{text}</b></i>
})
export default React.memo(function MatrixRain(){
 return <div className="se-rain" aria-hidden="true">{trails}</div>
})
