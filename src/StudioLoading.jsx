import React from 'react'
import './studio-loading.css'
export default function StudioLoading({kind='projects',label='Loading projects…'}){
 return <div className={'ns-loading ns-load-'+kind} role="status" aria-label={label}>
   {Array.from({length:kind==='search'?3:kind==='projects'?6:4},(_,i)=>
     <div key={i} aria-hidden="true"><i/><i/><i/></div>)}
 </div>
}
