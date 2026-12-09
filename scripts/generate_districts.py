import json, random, sys
random.seed(42)
# (state, district, aspirational) -- aspirational flags per NITI Aayog ADP list for these names; all numbers below are synthetic
asp = {
 "Bihar":["Araria","Purnia","Katihar","Sitamarhi","Muzaffarpur","Begusarai","Khagaria","Banka","Jamui","Aurangabad","Gaya","Nawada","Sheikhpura"],
 "Uttar Pradesh":["Bahraich","Shravasti","Balrampur","Siddharthnagar","Chandauli","Sonbhadra","Fatehpur","Chitrakoot"],
 "Odisha":["Malkangiri","Koraput","Nabarangpur","Rayagada","Kalahandi","Nuapada","Bolangir","Gajapati","Dhenkanal","Kandhamal"],
 "Chhattisgarh":["Dantewada","Bijapur","Sukma","Narayanpur","Kanker","Bastar","Kondagaon","Rajnandgaon","Mahasamund","Korba"],
 "Haryana":["Nuh"],
}
other = [("Haryana","Gurugram"),("Maharashtra","Pune"),("Karnataka","Bengaluru Urban"),("Maharashtra","Mumbai Suburban"),
 ("Tamil Nadu","Chennai"),("Telangana","Hyderabad"),("West Bengal","Kolkata"),("Uttar Pradesh","Lucknow"),("Bihar","Patna"),
 ("Chhattisgarh","Raipur"),("Odisha","Khordha"),("Rajasthan","Jaipur"),("Gujarat","Ahmedabad"),("Madhya Pradesh","Indore"),
 ("Kerala","Ernakulam"),("Punjab","Ludhiana"),("Maharashtra","Nagpur"),("Tamil Nadu","Coimbatore"),("Andhra Pradesh","Visakhapatnam"),("Uttar Pradesh","Varanasi")]
st = {"Bihar":"BR","Uttar Pradesh":"UP","Odisha":"OD","Chhattisgarh":"CG","Haryana":"HR","Maharashtra":"MH","Karnataka":"KA","Tamil Nadu":"TN",
 "Telangana":"TS","West Bengal":"WB","Rajasthan":"RJ","Gujarat":"GJ","Madhya Pradesh":"MP","Kerala":"KL","Punjab":"PB","Andhra Pradesh":"AP"}
rows=[]
def mk(state,name,a):
    code = st[state] + "-" + "".join(c for c in name.upper() if c.isalpha())[:4]
    if a:
        kids = random.randint(180_000, 1_100_000); idx = random.randint(12, 42); claim = round(random.uniform(0.08,0.30),2)
    else:
        kids = random.randint(400_000, 2_200_000); idx = random.randint(55, 92); claim = round(random.uniform(0.30,0.65),2)
    years = list(range(2009, 2026))
    w = [random.uniform(0.9,1.1) * (1 + (0.012 if a else -0.004)*(y-2009)) for y in years]
    s = sum(w); byYear = {str(y): int(kids*wi/s) for y,wi in zip(years,w)}
    return {"code":code,"name":name,"state":state,"aspirational":a,"developmentIndex":idx,"baselineClaimRate":claim,"childrenByBirthYear":byYear}
for s_,ds in asp.items():
    for d in ds: rows.append(mk(s_,d,True))
for s_,d in other: rows.append(mk(s_,d,False))
codes=[r["code"] for r in rows]; assert len(codes)==len(set(codes)), [c for c in codes if codes.count(c)>1]
json.dump({"meta":{"synthetic":True,"generatedBy":"scripts/generate_districts.py (seed 42)","note":"District names are real; the aspirational flag follows NITI Aayog's Aspirational Districts Programme for the names included. ALL counts, indices and claim rates are synthetic. Replace with Census/NFHS/CRS data via the data adapter before any real analysis.","birthYears":[2009,2025]},"districts":rows}, open(sys.argv[1],"w"), indent=1)
print(len(rows), sum(sum(r["childrenByBirthYear"].values()) for r in rows))
