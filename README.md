# Secure Software Development Project - Vulnerability Assessment & Hardening

## 📋 Project Overview  
This project involved a comprehensive security assessment and hardening of a vulnerable Node.js/Express.js web application. The process followed a structured four-phase methodology, combining dynamic application security testing (DAST), static application security testing (SAST), and manual validation to identify and remediate security vulnerabilities.

---

## 👥 Team Members  
- **Habiba Khamis** (2305062)  
- **Jana Mohamed** (2305053)  

**Repository:** [GitHub - jana1506/vuln-node-app-hardened](https://github.com/jana1506/vuln-node-app-hardened)  
**Video Demonstration:** Available at `prjssd`

---

## 🚀 Project Phases

### **Phase A: Initial Setup & DAST Scanning**
- Started the vulnerable Node.js app on port `5000`
- Used **OWASP ZAP** for dynamic scanning
- Killed previous ZAP instances and started a new daemon on port `8080`
- Ran baseline scan with `zap_scan.sh` script
- **Results:** 3 Medium, 4 Low, and 2 Informational alerts identified

### **Phase B: SAST Scanning with Semgrep**
- Used **Semgrep** with default rules (`p/javascript`, `p/nodejs`)
- Scanned 23 files with 68 rules
- **Results:** 16 security findings across multiple files including:
  - SQL Injection (`order.js`)
  - Hardcoded JWT secrets (`user.js`)
  - Server-Side Template Injection (`frontend.js`)
  - Open Redirect (`system.js`)
  - Insecure session cookie settings (`server.js`)

### **Phase C: Vulnerability Remediation**
Implemented security fixes across multiple layers:

#### 1. **Server Configuration**
- Added **Helmet.js** for security headers
- Hardened session cookies: `httpOnly`, `sameSite`, `maxAge`
- Moved secrets to environment variables

#### 2. **System Routes**
- Implemented input validation with whitelist regex
- Replaced `execSync()` with `execFile()` to prevent RCE
- Added domain allow-list for redirects

#### 3. **User Authentication**
- Replaced MD5 with **bcrypt** for password hashing
- Secured JWT: forced HS256 algorithm, added expiration
- Removed sensitive data from API responses

#### 4. **Database Operations**
- Replaced string concatenation with **parameterized queries**
- Used Sequelize replacements for SQL injection prevention

#### 5. **Validation & Encoding**
- Implemented whitelist validation for all user inputs
- Added output encoding through template engine
- Configured Content Security Policy headers

### **Phase D: Post-Remediation Validation**
- **ZAP Rescan:** Zero alerts found after hardening
- **Semgrep Rescan:** Only 1 finding remaining (accepted risk)
- **Manual Testing:** All critical vulnerabilities successfully mitigated
- **Splunk Analysis:** Correlated network logs with identified vulnerabilities

---

## 📊 Results Summary

| Vulnerability Category | Before | After | Status |
|------------------------|--------|-------|---------|
| **Critical** (RCE/SQLi/SSTI) | 5 | 0 | ✅ Remediated |
| **High** (Broken Auth) | 4 | 0 | ✅ Remediated |
| **Medium** (XSS/Redirect) | 2 | 0 | ✅ Remediated |
| **Low/Audit** (Cookies) | 5 | 1 | 🔵 Accepted Risk |
| **Total Findings** | 16 | 1 | **94% Improvement** |

---

## 🛠️ Tools Used

- **OWASP ZAP** (DAST Scanner)
- **Semgrep** (SAST Scanner)
- **Splunk** (Log Analysis & Correlation)
- **Postman** (Manual API Testing)
- **Docker** (Containerized Scanning)
- **bcrypt** (Password Hashing)
- **Helmet.js** (Security Headers)

---

## 🔒 Key Security Improvements

1. **Authentication & Session Management**
   - Secure password hashing with bcrypt
   - Hardened session cookies with proper attributes
   - JWT algorithm enforcement and expiration

2. **Input Validation & Sanitization**
   - Whitelist-based input validation
   - Parameterized SQL queries
   - Safe command execution with `execFile()`

3. **Output Security**
   - Content Security Policy headers
   - Automatic HTML escaping
   - Safe redirect validation

4. **Server Hardening**
   - Security headers via Helmet.js
   - Environment-based configuration
   - Proper error handling without information disclosure

---

## 📈 Testing Validation

All fixes were validated through:
1. Automated ZAP scanning (0 alerts post-fix)
2. Semgrep SAST scanning (1 finding remaining)
3. Manual exploitation attempts:
   - SQL Injection: Blocked
   - RCE/Command Injection: Blocked
   - XSS/SSTI: Safely rendered
   - Path Traversal: Blocked

---

## 🎯 Lessons Learned

1. **Security is a layered approach** – combining DAST, SAST, and manual testing provides comprehensive coverage
2. **Input validation is crucial** – whitelist validation prevents multiple attack vectors
3. **Secure defaults matter** – frameworks should be configured with security in mind from the start
4. **Monitoring complements testing** – Splunk analysis showed real attack traffic patterns
5. **Remediation requires understanding** – fixing vulnerabilities requires understanding both the exploit and the proper mitigation

---

## 📝 Future Recommendations

1. Implement **rate limiting** to prevent brute-force attacks
2. Add **security-focused unit tests** to maintain security posture
3. Regular **dependency vulnerability scanning**
4. Implement **security headers monitoring**
5. Consider **Web Application Firewall** (WAF) for additional protection

---

## 📚 References

- OWASP Top 10 2021
- Semgrep Rule Documentation
- OWASP ZAP Documentation
- Express.js Security Best Practices
- Node.js Security Checklist

---

**Project Status:** ✅ Completed  
**Security Improvement:** 94% reduction in vulnerabilities  
**Final Assessment:** Production-ready with hardened security posture
