import { useCallback,useEffect,useRef,useState } from 'react'
import { listPredictions } from '../services/firestoreService'
import type { Prediction } from '../types/domain'

export function usePredictions(uid:string|undefined){
 const [predictions,setPredictions]=useState<Prediction[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('')
 const generation=useRef(0)
 const refresh=useCallback(async()=>{const request=++generation.current;if(!uid){setPredictions([]);setLoading(false);return}setLoading(true);try{const next=await listPredictions(uid);if(request===generation.current){setPredictions(next);setError('')}}catch(e){if(request===generation.current)setError(e instanceof Error?e.message:'Could not load your predictions.')}finally{if(request===generation.current)setLoading(false)}},[uid])
 useEffect(()=>{void refresh()},[refresh])
 return {predictions,loading,error,refresh}
}
