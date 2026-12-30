---
prefix: CRY
label: Cryptography
scopes: frontend, mobile, backend, infrastructure
---

# Cryptography

Two questions: is something weak **today**, and what must change before a large quantum computer exists? Keep them apart in each finding.

The area `security` has the passwords, the random values, the checks of certificates that are turned off, and the secrets in git. Do not report them here. If the project uses no cryptography at all, also no TLS that it configures, write `Not used` in the table "Areas", with the search that shows it.

First fill the table "Cryptography in use" of `DETAILS.md`, from the list of the measurements: one row for each use, not for each call. Name the purpose, the algorithm with its key size and mode, the place, how long the data must stay secret or the signature must stay valid, and what a quantum computer does to it. Write "not known" where the code and the documents do not show it. A choice that a library, a platform, or a cloud service makes counts too: find it in the official documentation of the installed version.

## Weak today
- Is there an algorithm or a key size that the current official guidance does not accept (for example MD5, SHA-1, DES, RC4, a short RSA key) in a place where security depends on it? Read the guidance, and give its address.
- **Mode**: is encrypted data also protected against a change (AES-GCM, ChaCha20-Poly1305, or a separate MAC over all of it)? ECB, and CBC or CTR without a MAC, are not.
- **Nonce or IV**: can the same one be used 2 times with the same key? Look at a fixed value, a value from an ID or a time, a counter that starts again after a restart, and an update of the same record. For GCM, one repeat is enough to break it.
- **Tag**: is its length checked before the decryption? Is the result used before the check is finished? Does the check cover the ID of the record and the version, so that nobody can move a value to another record?
- **Key from a password**: does it come from a slow function that is made for this, with a random salt? A plain hash is not enough.
- **Signatures and tokens**: does the code that verifies fix the algorithm, or does the message choose it? Are signatures and MACs compared in constant time?
- **Own construction**: is there an own cipher, an own protocol, or an own combination of parts, where the platform or a known library has a complete one?
- **TLS**: which versions, groups, and cipher suites does the code or the configuration set? Does a setting permit an old one, or turn off a newer one that the platform would use?

## Keys
- Where does each key come from, where is it stored, and who can read it? Is it apart from the data that it protects?
- Is one key used for 2 purposes, for all customers, or for all environments?
- Can a key be replaced **without losing data**? Look for the version of the key next to the data, and for code that reads old values while it writes new ones. What happens to data and tokens when a key leaks?
- Does a certificate or a key have an end date that nobody watches?

## A quantum computer
What it does: RSA, Diffie-Hellman, and elliptic curves (ECDH, ECDSA, Ed25519, X25519) break, at each key size. Symmetric encryption, MACs, and hashes such as AES, HMAC, and SHA-256 stay usable, so do not ask to replace them. The standards for the replacement are ML-KEM for the exchange of keys, and ML-DSA and SLH-DSA for signatures. A **hybrid** uses an old and a new algorithm together, and stays safe while one of them is.

- **Secret for a long time**: which data can somebody record today and read later? The connections and the files whose key was exchanged or encrypted with RSA or an elliptic curve. How many years must this data stay secret?
- **Connections**: does the installed version of the runtime, the proxy, or the cloud service offer a hybrid exchange of keys, and is it on by default? Does an own list of groups or curves turn it off? This is often the first and the smallest change.
- **Stored data**: is a data key encrypted with an RSA or elliptic key, for example for a partner, a backup, or an archive? A new exchange does not protect copies that others already have.
- **Signatures**: which ones must be trusted for many years, or cannot be changed later: firmware, updates of an app, documents, a root key in a device? A signature of a session of some minutes can wait.
- **Ready for a change**: is the algorithm written in one place and named next to the data, or fixed in many files, a column length, a protocol, or a client that is already installed? New keys and signatures are much larger: which limit breaks (a cookie, a header, a column, a message)?
- **Dependence on others**: which partner, library, or device decides the algorithm? What does its official documentation say about the change?

Recommend in this order: connections, then stored data with a long life, then signatures. Recommend a hybrid, or the choice of the platform, before an own combination. Recommend only what the official documentation of the installed or the next supported version has. If nothing is ready, the fix is to make the algorithm replaceable, and to note who decides.

## Severity
- **Weak today**: from the real effect, with CVSS and CWE, as for a security finding.
- **Quantum computer**: never critical or high, because no computer can do it today. **Medium** when data must stay secret, or a signature must stay valid, after the date when the official plan ends the algorithm, or for 10 years or more. **Low** for the rest. Write `Not scored: readiness for quantum computers` in the field CVSS, and `None: no weakness today` in the field CWE.
- One finding for one cause: "the connections have no hybrid exchange" is one finding with its places, not one for each service.
- Say "a quantum computer can break this later". Do not write that it is broken, and do not give a year from memory. The dates of the official plans are in the measurements.
- What the code does not show, for example the setting of a CDN, a load balancer, or a certificate, is "Not checked". Give the owner the place or the command to look. Do not send a request to a live system.
