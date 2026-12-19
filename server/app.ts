import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import {rateLimit} from 'express-rate-limit'
import mongoose from 'mongoose'
export const app=express()
app.use(helmet(),cors({origin:'http://127.0.0.1:5174'}),express.json({limit:'1mb'}))
app.use('/api',rateLimit({limit:300,windowMs:60000}),(req,res,next)=>{
if(!['GET','HEAD'].includes(req.method)&&!req.is('application/json'))return res.status(415).json({error:'JSON required'})
next()
})
app.get('/api/health',(_,res)=>{const ready=mongoose.connection.readyState===1;res.status(ready?200:503).json({ready})})
app.use(express.static('dist/public'))
