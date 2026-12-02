import { useCallback, useEffect, useRef, useState } from 'react'
import { listFavoriteTeams, toggleFavorite } from '../services/firestoreService'

export type FavoriteTeam = { id:number; name:string; slug:string; imageUrl:string|null }

export function useFavorites(uid:string|undefined) {
  const [favorites,setFavorites]=useState<FavoriteTeam[]>([])
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const generation=useRef(0)
  const refresh=useCallback(async()=>{
    const request=++generation.current
    if(!uid){setFavorites([]);setLoading(false);return}
    setLoading(true)
    try{const next=await listFavoriteTeams(uid);if(request===generation.current){setFavorites(next);setError('')}}
    catch(e){if(request===generation.current)setError(e instanceof Error?e.message:'Could not load favorite teams.')}
    finally{if(request===generation.current)setLoading(false)}
  },[uid])
  useEffect(()=>{void refresh()},[refresh])
  const toggle=useCallback(async(team:FavoriteTeam)=>{
    if(!uid)return
    const request=generation.current
    try{
      await toggleFavorite(uid,team)
      if(request===generation.current){setFavorites(current=>current.some(item=>item.id===team.id)?current.filter(item=>item.id!==team.id):[...current,team]);setError('')}
      return true
    }catch(e){if(request===generation.current)setError(e instanceof Error?e.message:'Could not update favorite teams.');return false}
  },[uid])
  return {favorites,loading,error,refresh,toggle}
}
