import test from "node:test";
import assert from "node:assert/strict";
import {calculateBookingAmount,isAllowedRole,isValidTimeRange} from "../lib/validation";
import {createDemoData} from "../lib/demo-data";
import {createDemoSession,verifyDemoSession} from "../lib/demo-auth";
import {POST as createDemoLogin} from "../app/api/demo/session/route";
import {NextRequest} from "next/server";
import crypto from "crypto";

test("booking time validation rejects invalid and reversed intervals",()=>{
  assert.equal(isValidTimeRange("08:00","09:00"),true);
  assert.equal(isValidTimeRange("09:00","08:00"),false);
  assert.equal(isValidTimeRange("25:00","26:00"),false);
});

test("booking pricing is computed for each supported pricing type",()=>{
  assert.equal(calculateBookingAmount("hourly",240,"08:00","09:30"),360);
  assert.equal(calculateBookingAmount("fixed",155,"08:00","09:00"),155);
  assert.equal(calculateBookingAmount("area",20,"08:00","09:00",2.5),50);
  assert.equal(calculateBookingAmount("area",20,"08:00","09:00"),null);
});

test("role checks do not authorize a farmer for owner actions",()=>{
  assert.equal(isAllowedRole("farmer",["farmer"]),true);
  assert.equal(isAllowedRole("farmer",["owner"]),false);
  assert.equal(isAllowedRole("administrator",["farmer","owner"]),false);
});

test("demo seed data is complete and all sample bookings reference valid records",()=>{
  const demo=createDemoData();
  assert.equal(demo.users.filter(user=>user.role==="farmer").length,8);
  assert.equal(demo.users.filter(user=>user.role==="owner").length,5);
  assert.equal(demo.tubewells.length,10);
  assert.equal(demo.bookings.length,15);
  assert.equal(demo.payments.length,15);
  assert.deepEqual(new Set(demo.tubewells.map(well=>well.pricing)),new Set(["hourly","area","fixed"]));
  assert.ok(demo.bookings.some(booking=>booking.status==="pending"));
  assert.ok(demo.bookings.some(booking=>booking.status==="confirmed"));
  assert.ok(demo.bookings.some(booking=>booking.status==="completed"));
  assert.ok(demo.payments.every(payment=>payment.status==="pending"));
  assert.ok(demo.bookings.every(booking=>
    demo.users.some(user=>user.id===booking.farmerId&&user.role==="farmer")&&
    demo.tubewells.some(well=>well.id===booking.tubewellId)));
  assert.ok(demo.payments.every(payment=>demo.bookings.some(booking=>booking.id===payment.bookingId)));
});

test("demo sessions are signed, expire, and require explicit server-side enablement",async()=>{
  const originalMode=process.env.DEMO_MODE;
  const originalSecret=process.env.DEMO_SESSION_SECRET;
  process.env.DEMO_MODE="true";
  process.env.DEMO_SESSION_SECRET="test-only-demo-session-secret-with-32-characters";
  try {
    const token=await createDemoSession({role:"administrator",userId:"admin-1",name:"Demo Admin",phone:"9999999993"});
    assert.equal((await verifyDemoSession(token))?.role,"administrator");
    const [payload,signature]=token.split(".");
    const invalidSignature=`${signature[0]==="A"?"B":"A"}${signature.slice(1)}`;
    assert.equal(await verifyDemoSession(`${payload}.${invalidSignature}`),null);
    const expiredPayload=Buffer.from(JSON.stringify({
      role:"administrator",userId:"admin-1",name:"Demo Admin",phone:"9999999993",expiresAt:Date.now()-1,
    })).toString("base64url");
    const expiredSignature=crypto.createHmac("sha256",process.env.DEMO_SESSION_SECRET).update(expiredPayload).digest("base64url");
    assert.equal(await verifyDemoSession(`${expiredPayload}.${expiredSignature}`),null);
    process.env.DEMO_MODE="false";
    assert.equal(await verifyDemoSession(token),null);
  } finally {
    if(originalMode===undefined)delete process.env.DEMO_MODE;else process.env.DEMO_MODE=originalMode;
    if(originalSecret===undefined)delete process.env.DEMO_SESSION_SECRET;else process.env.DEMO_SESSION_SECRET=originalSecret;
  }
});

test("demo login strips existing Supabase auth cookies before issuing its isolated session",async()=>{
  const originalMode=process.env.DEMO_MODE;
  const originalSecret=process.env.DEMO_SESSION_SECRET;
  process.env.DEMO_MODE="true";
  process.env.DEMO_SESSION_SECRET="test-only-demo-session-secret-with-32-characters";
  try {
    const request=new NextRequest("http://localhost/api/demo/session",{
      method:"POST",
      headers:{"content-type":"application/json",cookie:"sb-test-auth-token=old-session"},
      body:JSON.stringify({role:"farmer",phone:"9999999991",password:"Farmer@123"}),
    });
    const response=await createDemoLogin(request);
    assert.equal(response.status,200);
    const cookies=response.cookies.getAll();
    assert.ok(cookies.some(cookie=>cookie.name==="jal-demo-session"&&cookie.httpOnly));
    assert.ok(cookies.some(cookie=>cookie.name==="sb-test-auth-token"&&cookie.value===""&&cookie.maxAge===0));
  } finally {
    if(originalMode===undefined)delete process.env.DEMO_MODE;else process.env.DEMO_MODE=originalMode;
    if(originalSecret===undefined)delete process.env.DEMO_SESSION_SECRET;else process.env.DEMO_SESSION_SECRET=originalSecret;
  }
});

test("MySQL schema defines all required project entities and relational constraints",()=>{
  const fs=require("node:fs");
  const sql=fs.readFileSync("../backend/database/schema.sql","utf8");
  for(const table of ["profiles","tubewells","farmer_tubewells","pricing_rules","availability_slots","bookings","payments","notifications","audit_logs","api_rate_limits"])
    assert.match(sql,new RegExp(`create table if not exists ${table}\\b`,"i"));
  assert.match(sql,/uq_booking_idempotency/i);
  assert.match(sql,/fk_bookings_farmer/i);
  assert.match(sql,/fk_payments_booking/i);
  assert.match(sql,/chk_availability_capacity/i);
});
