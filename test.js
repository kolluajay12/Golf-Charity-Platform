const axios = require('axios');
(async () => {
   try {
     const res1 = await axios.post('http://localhost:5000/api/auth/register', { name: "test", email: "test" + Date.now() + "@test.com", password: "password" });
     const token = res1.data.token;
     await axios.put('http://localhost:5000/api/auth/profile', { customCharityPercentage: 50 }, { headers: { Authorization: "Bearer " + token } });
     console.log('Success');
   } catch(err) {
     console.error("FAIL:", err.response ? err.response.data : err.message);
   }
})();
