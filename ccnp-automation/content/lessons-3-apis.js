/* Module 3: APIs and data models (blueprint 1.3, 1.6, 2.7). Source: Guide 1 sections 5, 6 and 7. */
(window.Z2H = window.Z2H || {}); (Z2H.L = Z2H.L || {});

Z2H.L['yang-models'] = {
  id: 'yang-models',
  hook: "YANG is the blueprint that tells a device what its data looks like, and every RESTCONF URI and NETCONF payload is built from it.",

  what: [
    "**YANG** is a data modelling language. A YANG model describes **configuration data, state data, remote procedure calls (RPCs) and notifications** for a device. It is defined in RFC 7950 (YANG 1.1), which replaced the original RFC 6020 (YANG 1.0).",
    "YANG is **not a transport** and it is **not a process language**. It does not send anything. NETCONF, RESTCONF and gRPC are the protocols that carry data, usually as XML or JSON, in the shape the model describes.",
    "The model itself is the **schema tree**. The live data on a device is the **data tree**. A **module** is a single YANG file. A **model** can be made of many modules. The module name must match the filename, and the revision date is part of the file name, for example `acme-module@2007-06-09.yang`.",
    "Models come from three kinds of source: the **IETF** (vendor-neutral, for example `ietf-interfaces`), **OpenConfig**, and **vendors** (for example `Cisco-IOS-XE-native`)."
  ],
  why: [
    "Without a model, a script has to guess what the device returns. With a model, a script knows the exact names, types and structure, so a request built from the model either works or fails with a clear error.",
    "Many exam questions are small: which statement holds a value, which needs a key, which header line is mandatory. They are easy once you have the vocabulary."
  ],
  how: [
    "A module starts with a header. The **namespace** (a globally unique URI) and the **prefix** are mandatory. Other header lines include organization, contact, description, revision, and `import` or `include` to bring in other modules.",
    "The main building blocks are **container**, **list**, **leaf** and **leaf-list**. A container groups child nodes and holds no value itself. A list is a collection of entries, and every entry is identified by a **key** that must be unique. A leaf holds exactly one value and has no children. A leaf-list holds several values of the same type.",
    "A **typedef** defines your own type based on a built-in one, for example a `percentage` that is a `uint8` limited to 0 to 100. Built-in types include int8 to int64, uint8 to uint64, decimal64, string, enumeration, boolean, bits, binary, leafref, identityref, empty, union and instance-identifier.",
    "Standard types come in imported modules. RFC 6991 provides `ietf-yang-types` (counter32, counter64, gauge, date-and-time, mac-address, uuid) and `ietf-inet-types` (ipv4-address, ip-prefix, port-number, as-number, domain-name, uri). You import a module with a prefix and use the type as `inet:ipv4-address`.",
    "A client walks the schema tree to build a request. The path module, container, list key and leaf is exactly what you see later in a RESTCONF URI."
  ],
  tables: [
    { title: 'YANG statements you must recognise', head: ['Statement', 'Meaning', 'Remember'], rows: [
      ['container', 'Groups child nodes', 'Holds no value itself'],
      ['list', 'A collection of keyed entries', 'A key is required and unique per entry'],
      ['leaf', 'One value of one type', 'No children'],
      ['leaf-list', 'Several values of the same type', 'For example a list of member ports'],
      ['typedef', 'A custom type built from a base type', 'Reusable, can add a range'],
      ['import', 'Use definitions from another module', 'Needs a prefix']
    ] },
    { title: 'Where YANG models come from', head: ['Source', 'Example', 'Good for'], rows: [
      ['IETF', 'ietf-interfaces', 'Vendor-neutral, portable automation'],
      ['OpenConfig', 'openconfig-interfaces', 'Multi-vendor operator models'],
      ['Vendor', 'Cisco-IOS-XE-native', 'Platform-specific features, mirrors the CLI']
    ] }
  ],
  analogy: { title: 'A form template', text: "Think of a government form. The template says which boxes exist, how they are grouped, and what each box may contain: a number in this box, a date in that one, and several phone numbers in a list box. The filled-in forms are the data. YANG is the template, and RESTCONF or NETCONF is the postal service that carries the filled-in forms. A clerk will reject a form that has a box that is not on the template, which is how a device rejects a payload that does not match the model." },
  steps: [
    { t: 'Find the module', d: 'Decide whether an IETF, OpenConfig or vendor model covers what you need.' },
    { t: 'Read the header', d: 'Check namespace, prefix, revision and imports so you know exactly which version you are using.' },
    { t: 'Walk the tree', d: 'Follow container, list, leaf in the schema to the node you want.' },
    { t: 'Note the keys', d: 'For each list, identify the key. You need it to select one entry in a URI.' },
    { t: 'Check the types', d: 'Respect type and range rules such as VLAN IDs from 1 to 4094.' },
    { t: 'Build the payload', d: 'Mirror the YANG structure in JSON or XML.' }
  ],
  cli: [
    { cmd: `list vlan {
  key "id";
  leaf id   { type int; range 1..4094; }
  leaf name { type string; }
  leaf-list member-ports { type string; }
}`, mode: 'YANG · list, leaf, leaf-list', explain: 'A keyed list of VLANs. The key id is unique per entry. member-ports can hold many string values.' },
    { cmd: `typedef percentage {
  type uint8 { range "0..100"; }
}`, mode: 'YANG · typedef', explain: 'Defines a custom type that only accepts whole numbers from 0 to 100.' },
    { cmd: `import ietf-inet-types { prefix inet; }
leaf ip { type inet:ipv4-address; }`, mode: 'YANG · import', explain: 'Imports a standard module with prefix inet and uses its ipv4-address type for the leaf.' },
    { cmd: `{
  "vlan": [
    { "id": 100, "name": "Engineering", "member-ports": ["Gi1/0/1", "Gi1/0/2"] }
  ]
}`, mode: 'JSON · data that follows the model', explain: 'An instance of the model above. The list entry has a key, a leaf and two values in the leaf-list.' },
    { cmd: `acme-module@2007-06-09.yang`, mode: 'File name rule', explain: 'The module name must match the file name, and the revision is part of the name.' }
  ],
  useCases: [
    { t: 'Reading interface state from many vendors', d: 'ietf-interfaces gives the same structure on every device that supports it.' },
    { t: 'Using a vendor feature with no standard model', d: 'Fall back to Cisco-IOS-XE-native, which mirrors the CLI hierarchy.' },
    { t: 'Checking that a payload is valid', d: 'Validate the JSON against the model rules before sending it to the device.' },
    { t: 'Documenting an API contract', d: 'A YANG file is the exact definition that both sides agree on.' }
  ],
  mistakes: [
    { t: 'Calling YANG a protocol', d: 'YANG is a modelling language. NETCONF, RESTCONF and gRPC are the protocols that carry the data.' },
    { t: 'Forgetting the key of a list', d: 'A list must have a key. Without it you cannot address one entry.' },
    { t: 'Confusing leaf and leaf-list', d: 'leaf holds one value. leaf-list holds several of the same type.' },
    { t: 'Ignoring the revision', d: 'The revision is part of the file name and the module version. Different revisions can have different fields.' }
  ],
  troubleshooting: [
    { symptom: 'A payload is rejected as invalid', check: 'Does every field exist in the model, with the right type and range?', fix: 'GET a working object, edit it, and send it back. Use YANG Suite to browse the real schema.' },
    { symptom: 'Request path returns not found', check: 'Does the device support the module and revision you are using?', fix: 'List the supported modules from the device, then use a supported model.' },
    { symptom: 'A list entry cannot be selected in the URI', check: 'Is the list key included in the path?', fix: 'Add the key with the list=key syntax. For several keys, separate them with commas.' }
  ],
  exam: [
    "YANG models **config data, state data, RPCs and notifications**. RFC **7950** is YANG 1.1 and RFC **6020** is YANG 1.0.",
    "YANG is **not a transport and not a process language**. NETCONF, RESTCONF and gRPC carry the data as XML or JSON.",
    "**Schema tree** is the model. **Data tree** is the run-time instance. A **module** is one file. A **model** may be many modules.",
    "**namespace** (unique URI) and **prefix** are mandatory in the header.",
    "**container** groups nodes and holds no value. **list** needs a **key**. **leaf** is one value. **leaf-list** is many values of one type. **typedef** defines a custom type.",
    "Model sources: **IETF** (vendor-neutral), **OpenConfig**, **vendor** (Cisco-IOS-XE-native).",
    "RFC 6991 types: ietf-yang-types and ietf-inet-types (ipv4-address, ip-prefix, port-number, as-number, domain-name, uri)."
  ],
  quiz: [
    { q: 'Which YANG statement groups child nodes but holds no value of its own?', options: ['leaf', 'leaf-list', 'container', 'typedef'], answer: 2, why: 'A container is a grouping node with children. A leaf holds exactly one value.' },
    { q: 'What is required for every YANG list?', options: ['A key', 'A typedef', 'An import', 'A revision'], answer: 0, why: 'Every list entry is identified by a key that must be unique.' },
    { q: 'Which of these is mandatory in a YANG module header?', options: ['contact', 'description', 'namespace and prefix', 'revision'], answer: 2, why: 'namespace and prefix are mandatory. Contact, description and revision are recommended but not required.' },
    { q: 'What is the relationship between YANG and RESTCONF?', options: ['YANG is the transport and RESTCONF is the model', 'YANG describes the data and RESTCONF carries it over HTTP', 'They are the same thing', 'YANG replaces HTTP'], answer: 1, why: 'YANG is the model. RESTCONF, NETCONF and gRPC are transports that carry data that follows the model.' },
    { q: 'Which model type is vendor-neutral and good for portable automation?', options: ['Cisco-IOS-XE-native', 'ietf-interfaces', 'A private typedef', 'A leaf-list'], answer: 1, why: 'IETF models are vendor-neutral. Native models are vendor-specific and mirror the CLI.' }
  ],
  flash: [
    { q: 'What does YANG model?', a: 'Configuration data, state data, RPCs and notifications.' },
    { q: 'Which RFC defines YANG 1.1?', a: 'RFC 7950 (RFC 6020 is YANG 1.0).' },
    { q: 'Leaf versus leaf-list?', a: 'leaf is a single value. leaf-list is many values of the same type.' },
    { q: 'What does a list need?', a: 'A key, unique per entry.' },
    { q: 'Mandatory module header statements?', a: 'namespace and prefix.' },
    { q: 'Standard types module for IP addresses?', a: 'ietf-inet-types from RFC 6991.' }
  ],
  glossary: [
    { term: 'YANG', def: 'A data modelling language for configuration, state, RPCs and notifications.' },
    { term: 'Schema tree', def: 'The structure defined by the YANG model.' },
    { term: 'Data tree', def: 'The run-time instance of the data that follows the schema.' },
    { term: 'Container', def: 'A node that groups children and holds no value.' },
    { term: 'Leaf-list', def: 'A node that holds multiple values of the same type.' },
    { term: 'OpenConfig', def: 'A set of vendor-neutral models written by network operators.' }
  ],
  conceptual: false,
};

Z2H.L['restconf-netconf'] = {
  id: 'restconf-netconf',
  hook: "Read a RESTCONF URI left to right and you walk the YANG tree: module, container, list, key, leaf.",

  what: [
    "**RESTCONF** exposes YANG-modelled data over HTTP or HTTPS. It uses the same model-driven approach as NETCONF, but replaces XML RPCs with ordinary REST verbs: GET, POST, PUT, PATCH and DELETE.",
    "A RESTCONF server has three **root paths**. `/restconf/data/` holds configuration and state. `/restconf/operations/` is for RPCs and actions. `/restconf/streams/` carries notifications using Server-Sent Events.",
    "The **default encoding is XML**. To work with JSON, send the header `Accept: application/yang-data+json`, and for requests with a body send a matching `Content-Type`.",
    "**NETCONF** is the sibling protocol. It uses SSH and XML RPCs and is **transactional**, so a change is applied entirely or not at all. RESTCONF trades that for simplicity and familiar web tools."
  ],
  why: [
    "RESTCONF gives you structured data and meaningful error codes instead of text you have to parse. It works with the same tools as any other web API, such as curl, Postman and Python requests.",
    "The exam tests URI construction, verb choice, the model you should prefer and the meaning of status codes. These are easy marks if you drill them."
  ],
  how: [
    "Build the URI by walking the schema tree: `/restconf/data/<module>:<container>/<list>=<key>/<child>`. For example `ietf-interfaces:interfaces/interface=GigabitEthernet1/ipv4/address` selects the IPv4 address data of one interface.",
    "Choose the verb for the job. **GET** reads. **POST** creates a new resource. **PUT** replaces an existing resource completely. **PATCH** merges your data into an existing resource. **DELETE** removes it. A common trap is mixing up PUT (replace everything) and PATCH (merge).",
    "Prefer a **standard model** such as `ietf-interfaces` because it is vendor-neutral and portable. Use `Cisco-IOS-XE-native` when you need a platform feature that has no standard model, because it mirrors the full CLI hierarchy.",
    "Payloads mirror the YANG structure. Fields that are not in the schema, or missing required fields, are rejected. The efficient workflow is: **GET a working object, edit it, send it back.** Check what the device supports with `GET /restconf/data/ietf-yang-library:modules-state`.",
    "To explore models, use **YANG Suite**. It runs with Docker Compose and needs about 3.5 GB of memory for large Cisco models. The flow is connect (device profile), download models from the device, explore the tree, then send. The Generate APIs feature builds an OpenAPI spec with Swagger UI, or you can copy requests into Postman or Bruno. Downloading models from the device guarantees your requests match the schema the device really runs."
  ],
  tables: [
    { title: 'RESTCONF verbs', head: ['Verb', 'Effect', 'Think of it as'], rows: [
      ['GET', 'Read', 'Look'],
      ['POST', 'Create a new resource', 'Add'],
      ['PUT', 'Replace an existing resource completely', 'Overwrite'],
      ['PATCH', 'Merge into an existing resource', 'Update some fields'],
      ['DELETE', 'Remove', 'Delete']
    ] },
    { title: 'Troubleshooting status codes', head: ['Code', 'Meaning', 'What to check'], rows: [
      ['401', 'Bad credentials or privilege', 'Login details and AAA'],
      ['403', 'Authenticated but not permitted', 'Privilege 15 or RBAC, HTTP access-class'],
      ['404', 'Wrong path or unsupported module', 'Path and modules-state list'],
      ['405', 'Method not allowed on this resource', 'Use a verb the resource supports'],
      ['409', 'Conflict with current state', 'GET the current config and adjust'],
      ['500', 'Device-side failure', 'Syntax and types, possible platform bug']
    ] }
  ],
  analogy: { title: 'A library catalogue', text: "The URI is a catalogue reference that walks from the building, to the floor, to the shelf, to the book. The verbs are what you do there: look at the book (GET), add a new book (POST), swap the whole book for a new edition (PUT), correct a few pages (PATCH), or take it off the shelf for good (DELETE). The librarian (the device) checks your request slip against the catalogue rules and refuses it with a numbered reason if something is wrong." },
  steps: [
    { t: 'Pick the root', d: 'Use /restconf/data for config and state, /restconf/operations for actions, /restconf/streams for notifications.' },
    { t: 'Walk the model', d: 'Add module:container/list=key/child to reach exactly the node you want.' },
    { t: 'Choose the verb', d: 'GET, POST, PUT, PATCH or DELETE depending on read, create, replace, merge or remove.' },
    { t: 'Set the headers', d: 'Accept: application/yang-data+json for JSON replies, and a matching Content-Type for bodies.' },
    { t: 'Send a valid body', d: 'Start from a GET of a working object. Edit it, then send it back.' },
    { t: 'Read the code', d: 'Use the status code table to decide whether the fix is credentials, path, verb or data.' }
  ],
  cli: [
    { cmd: `curl -k -u cisco:cisco -H "Accept: application/yang-data+json" \\
  https://10.1.1.1/restconf/data/ietf-interfaces:interfaces/interface=GigabitEthernet1/ipv4/address`, mode: 'RESTCONF · GET', explain: 'Reads one interface IPv4 address as JSON. The URI follows module, container, list=key, child.' },
    { cmd: `curl -k -u cisco:cisco -X PATCH \\
  -H "Accept: application/yang-data+json" \\
  -H "Content-Type: application/yang-data+json" \\
  -d @payload.json \\
  https://10.1.1.1/restconf/data/ietf-interfaces:interfaces/interface=GigabitEthernet2`, mode: 'RESTCONF · PATCH', explain: 'Merges the payload into the existing interface. Existing fields that are not in the payload stay the same.' },
    { cmd: `curl -k -u cisco:cisco -H "Accept: application/yang-data+json" \\
  https://10.1.1.1/restconf/data/ietf-yang-library:modules-state`, mode: 'RESTCONF · supported models', explain: 'Lists the YANG modules the device supports. Use it when you get a 404 on a path.' },
    { cmd: `{
  "ietf-interfaces:interface": {
    "name": "GigabitEthernet2",
    "type": "iana-if-type:ethernetCsmacd",
    "enabled": true
  }
}`, mode: 'JSON · payload.json', explain: 'The body mirrors the YANG structure. A field that is not in the schema makes the device reject the request.' },
    { cmd: `/restconf/data/        config and state
/restconf/operations/  RPCs and actions
/restconf/streams/     notifications (SSE)`, mode: 'Root paths', explain: 'Three roots to remember. Data is the one you use most.' }
  ],
  useCases: [
    { t: 'Reading interface counters', d: 'GET the interface state from ietf-interfaces and compare the values in code.' },
    { t: 'Setting an IP address', d: 'PATCH the ipv4 container so other interface settings are not touched.' },
    { t: 'Finding a missing model', d: 'Query modules-state when a path returns 404.' },
    { t: 'Building scripts from a spec', d: 'Use YANG Suite Generate APIs to create an OpenAPI spec and Swagger UI for the exact models on your device.' }
  ],
  mistakes: [
    { t: 'Using PUT when you wanted to merge', d: 'PUT replaces the resource completely and can remove existing fields. Use PATCH to merge.' },
    { t: 'Forgetting the Accept header', d: 'The default encoding is XML. Request JSON with Accept: application/yang-data+json.' },
    { t: 'Mixing up 401 and 403', d: '401 means the login failed. 403 means the login worked but the user is not permitted.' },
    { t: 'Inventing a payload from memory', d: 'Start from a GET of a working object so the structure is already valid.' }
  ],
  troubleshooting: [
    { symptom: '404 Not Found on a path you are sure is right', check: 'Is the module supported by this software release? Look at ietf-yang-library:modules-state.', fix: 'Correct the path or use a model the device supports.' },
    { symptom: '403 Forbidden after a successful login', check: 'Is the user privilege level 15 or mapped to the right RBAC role? Is there an HTTP access-class?', fix: 'Fix the privilege or the access-class so HTTP access is permitted.' },
    { symptom: '409 Conflict when you try to create', check: 'Does the resource already exist or conflict with current state?', fix: 'GET the current configuration and use PATCH or PUT, or adjust the data.' }
  ],
  exam: [
    "RESTCONF roots: **/restconf/data**, **/restconf/operations**, **/restconf/streams** (SSE).",
    "URI pattern: **/restconf/data/module:container/list=key/child**.",
    "Verbs: **GET** read, **POST** create, **PUT** replace, **PATCH** merge, **DELETE** remove.",
    "Default encoding is **XML**. For JSON use **Accept: application/yang-data+json** and a matching Content-Type.",
    "**ietf-interfaces** is vendor-neutral. **Cisco-IOS-XE-native** mirrors the CLI. Prefer standard models.",
    "Codes: **401** credentials, **403** not permitted, **404** path or unsupported model, **405** method not allowed, **409** conflict, **500** device failure.",
    "Workflow: **GET a working object, edit, send back.** YANG Suite: connect, download, explore, send."
  ],
  quiz: [
    { q: 'Which RESTCONF verb replaces an existing resource completely?', options: ['PATCH', 'POST', 'PUT', 'GET'], answer: 2, why: 'PUT replaces the resource. PATCH merges. POST creates a new resource.' },
    { q: 'A RESTCONF request returns 404 for a path that is valid on another router. What should you check first?', options: ['The device may not support that YANG module', 'The password', 'The Content-Type only', 'The Ansible inventory'], answer: 0, why: '404 means a wrong path or an unsupported model. Check ietf-yang-library:modules-state.' },
    { q: 'Which header requests a JSON response from RESTCONF?', options: ['Accept: application/yang-data+json', 'Content-Type: text/plain', 'Authorization: JSON', 'X-Format: json'], answer: 0, why: 'The default encoding is XML. Accept with application/yang-data+json asks for JSON.' },
    { q: 'You get 403 after a correct login. What is the most likely issue?', options: ['The URI has a typo', 'The user is authenticated but lacks permission, for example privilege or HTTP access-class', 'The device is offline', 'The JSON is invalid'], answer: 1, why: '403 means authenticated but not permitted. Check privilege 15, RBAC and the HTTP access-class.' },
    { q: 'Which model should you prefer when both a standard and a native model offer the feature?', options: ['The native model, always', 'The standard IETF model, for portability', 'Neither, use CLI', 'The oldest revision'], answer: 1, why: 'Standard models are vendor-neutral and portable. Use native models when you need platform-specific features.' }
  ],
  flash: [
    { q: 'RESTCONF root paths?', a: '/restconf/data, /restconf/operations, /restconf/streams.' },
    { q: 'PUT versus PATCH?', a: 'PUT replaces completely. PATCH merges.' },
    { q: 'How do you ask for JSON?', a: 'Accept: application/yang-data+json' },
    { q: 'What does 409 mean?', a: 'Conflict with the current state. GET the current config and adjust.' },
    { q: 'How do you list supported models?', a: 'GET /restconf/data/ietf-yang-library:modules-state' },
    { q: 'What is NETCONF special for?', a: 'It is transactional: all or nothing.' }
  ],
  glossary: [
    { term: 'RESTCONF', def: 'An HTTP-based protocol for reading and changing YANG-modelled data.' },
    { term: 'NETCONF', def: 'An SSH and XML RPC protocol for YANG-modelled data, with transactions.' },
    { term: 'SSE', def: 'Server-Sent Events, used by RESTCONF streams for notifications.' },
    { term: 'YANG Suite', def: 'A Cisco tool to explore models and build requests from the device.' },
    { term: 'ietf-interfaces', def: 'A vendor-neutral YANG model for interfaces.' },
    { term: 'Payload', def: 'The body of a request, which mirrors the YANG structure.' }
  ],
  conceptual: false,
};

Z2H.L['rest-apis-auth'] = {
  id: 'rest-apis-auth',
  hook: "Every API call proves who you are, and the four common ways to do it differ in one thing: how long a stolen secret stays useful.",

  what: [
    "A **REST API** lets your code talk to a service over HTTP. In network automation you call the APIs of controllers and cloud services, such as Catalyst Center, Meraki Dashboard and Webex. You need to know how to find out what the API offers, and how to prove who you are.",
    "**OpenAPI** is a machine-readable description of an API: endpoints, methods, parameters, authentication and request and response bodies. **Swagger UI** turns an OpenAPI file into an interactive page where you can browse the API, try calls and see example responses. Some vendors only provide PDF or HTML guides.",
    "Authentication has four common methods: an **API key**, **Basic** authentication, a **bearer token**, and **OAuth 2.0**. They differ in how long the credential lives, whether it carries limited permissions, and how it is sent."
  ],
  why: [
    "Authentication choices decide how bad a leak is. A static key that never expires is dangerous in a repository. A short-lived token limits damage. The exam asks you to match methods to properties.",
    "Reading documentation correctly saves hours. Check authentication details and API versions first, use the examples as templates, and validate the responses you really get."
  ],
  how: [
    "An **API key** is a static string sent in a header such as `Authorization`, in a cookie or in a custom header like `X-API-Key`. It has no expiry and no scopes. Never put it in a URL because URLs end up in logs.",
    "**Basic** authentication sends `user:password` encoded in base64 on every request. Base64 is only obfuscation, not encryption, so HTTPS is mandatory. It has no expiry and no scopes.",
    "A **bearer token** is obtained by sending credentials once to an authentication endpoint. You then send `Authorization: Bearer <token>` on later calls. Tokens are short-lived and can carry scopes, so your script must refresh them when they expire.",
    "**OAuth 2.0** is delegated access. It has defined roles: the **resource owner**, the **client** and the **resource server**. It issues tokens with scopes and supports refresh and revocation. It is often used through an SSO or identity provider, for example with Webex or Meraki.",
    "Good practice applies to all methods: never hardcode secrets, rotate tokens, give the least privilege that works, and remove secrets from logs.",
    "Always check the response status. Learn the groups: **2xx** success, **3xx** redirect, **4xx** client error (fix your request), **5xx** server error (may be worth retrying)."
  ],
  tables: [
    { title: 'Authentication methods compared', head: ['Method', 'How it works', 'Expiry and scopes', 'Notes'], rows: [
      ['API key', 'Static string in a header, cookie or custom header', 'No expiry, no scopes', 'Never in a URL'],
      ['Basic', 'base64 of user:password on every request', 'No expiry, no scopes', 'Only obfuscated: HTTPS mandatory'],
      ['Bearer token', 'Log in once, then send Authorization: Bearer', 'Short-lived, can have scopes', 'Script must refresh it'],
      ['OAuth 2.0', 'Delegated access with an authorisation flow', 'Scopes, refresh, revocation', 'Often via an identity provider']
    ] },
    { title: 'HTTP status groups', head: ['Group', 'Meaning', 'Your action'], rows: [
      ['2xx', 'Success', 'Use the data'],
      ['3xx', 'Redirect', 'Follow the new location'],
      ['4xx', 'Client error', 'Fix the request. Do not retry blindly'],
      ['5xx', 'Server error', 'May retry with backoff if the call is safe']
    ] }
  ],
  analogy: { title: 'Getting into a building', text: "An API key is a house key that works forever and for every door: if you lose it, whoever finds it can walk in. Basic authentication is showing your ID card at the door every single time, in plain sight. A bearer token is a visitor badge from reception, valid for one day and for certain floors only. OAuth 2.0 is a hotel key card that a front desk issues on your behalf, limited to your floor, expires on checkout, and can be cancelled instantly." },
  steps: [
    { t: 'Read the API documentation', d: 'Use OpenAPI or Swagger UI. Check authentication and the API version first.' },
    { t: 'Choose the credential type the API supports', d: 'Use tokens over static keys when you have the choice.' },
    { t: 'Keep secrets out of code', d: 'Load them from environment variables or a secret store at run time.' },
    { t: 'Authenticate and store the token in memory', d: 'Do not write tokens to logs or files.' },
    { t: 'Call the API and check the status code', d: 'Treat any non-2xx result as a case you must handle.' },
    { t: 'Refresh on expiry', d: 'On 401, get a new token and retry once.' }
  ],
  cli: [
    { cmd: `import os, requests
token = requests.post(AUTH_URL, auth=(os.getenv("API_USER"), os.getenv("API_PASS")), timeout=(5, 15)).json()["Token"]
headers = {"Authorization": f"Bearer {token}"}
r = requests.get(API_URL, headers=headers, timeout=(5, 15))
r.raise_for_status()`, mode: 'Python · bearer token', explain: 'Exchanges credentials for a token once, then sends it in the Authorization header. Secrets come from environment variables. raise_for_status turns 4xx and 5xx into exceptions.' },
    { cmd: `curl -H "X-API-Key: $API_KEY" https://api.example.com/v1/devices`, mode: 'curl · API key', explain: 'A static key in a custom header. Reading it from an environment variable keeps it out of the command history and the repo.' },
    { cmd: `curl -u admin:$ADMIN_PASS https://api.example.com/v1/devices`, mode: 'curl · Basic auth', explain: 'curl base64-encodes user:password and sends it with every request. Safe only over HTTPS.' },
    { cmd: `GET /v1/devices HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOi...`, mode: 'HTTP · raw request', explain: 'What a bearer call looks like on the wire. The token follows the word Bearer in the Authorization header.' },
    { cmd: `openapi: 3.0.0
paths:
  /devices:
    get:
      security: [{ bearerAuth: [] }]`, mode: 'OpenAPI · snippet', explain: 'OpenAPI describes the endpoint, method and the authentication it needs, so tools such as Swagger UI can render and call it.' }
  ],
  useCases: [
    { t: 'Calling Catalyst Center', d: 'Log in once to get a token, then query devices with that token until it expires.' },
    { t: 'Webex or Meraki integrations', d: 'Use OAuth 2.0 so the app gets only the scopes it needs, with a refresh path.' },
    { t: 'Quick internal tool', d: 'An API key may be fine for a small read-only service, if it lives in a secret store and never in a URL.' },
    { t: 'Learning a new API', d: 'Open the Swagger UI, try the example call, and copy it into your script as a template.' }
  ],
  mistakes: [
    { t: 'Believing base64 is encryption', d: 'Basic auth is only obfuscated. Without HTTPS the password is exposed.' },
    { t: 'Putting an API key in the URL', d: 'URLs are logged by servers and proxies. Use a header.' },
    { t: 'Hardcoding credentials in the script', d: 'They end up in Git history. Use environment variables or a secret manager.' },
    { t: 'Never refreshing the token', d: 'Long jobs fail halfway when the token expires. Handle 401 by refreshing.' }
  ],
  troubleshooting: [
    { symptom: '401 Unauthorized on a call that worked an hour ago', check: 'Has the token expired?', fix: 'Request a new token, or use the refresh token, then retry once.' },
    { symptom: '403 Forbidden with a valid token', check: 'Does the token have the right scopes or role?', fix: 'Request a token with the needed scope or change the account role.' },
    { symptom: 'A password appears in the CI log', check: 'Was a secret printed, or sent in a URL or a debug line?', fix: 'Rotate the credential, remove the print and mask the variable in the CI system.' }
  ],
  exam: [
    "**API key**: static, no expiry, no scopes, never in URLs. **Basic**: base64 of user:password on every request, HTTPS mandatory.",
    "**Bearer token**: log in once, send **Authorization: Bearer**, short-lived, may carry scopes, must be refreshed.",
    "**OAuth 2.0**: delegated access. Roles: **resource owner, client, resource server**. Scopes, refresh and revocation. Often via SSO.",
    "**OpenAPI** describes the API in machine-readable form. **Swagger UI** makes it interactive.",
    "Best practice: **never hardcode secrets, rotate tokens, least privilege, sanitise logs.**",
    "Status groups: **2xx** success, **4xx** client error, **5xx** server error.",
    "Always set a **timeout** on requests and handle non-2xx responses."
  ],
  quiz: [
    { q: 'Which authentication method sends user:password encoded in base64 with every request?', options: ['Bearer token', 'OAuth 2.0', 'Basic authentication', 'API key in a cookie'], answer: 2, why: 'Basic authentication base64-encodes user:password on every request. This is obfuscation, not encryption, so HTTPS is required.' },
    { q: 'Which method issues short-lived credentials that can carry scopes and need refreshing?', options: ['Static API key', 'Basic authentication', 'Bearer token', 'IP allow list'], answer: 2, why: 'Bearer tokens are issued after login, expire quickly and may carry scopes.' },
    { q: 'What are the three roles in OAuth 2.0 named in the guide?', options: ['Resource owner, client, resource server', 'Admin, user, guest', 'Producer, broker, consumer', 'Client, router, switch'], answer: 0, why: 'OAuth 2.0 describes the resource owner, the client application and the resource server.' },
    { q: 'Where should an API key be sent?', options: ['In the URL query string', 'In a header, never in the URL', 'In the response body', 'In the DNS name'], answer: 1, why: 'URLs are logged in many places. Headers keep the key out of those logs.' },
    { q: 'What does Swagger UI do with an OpenAPI file?', options: ['Compiles it into firmware', 'Shows an interactive page to browse and try the API', 'Encrypts API traffic', 'Creates tokens'], answer: 1, why: 'Swagger UI renders the OpenAPI description as an interactive documentation page where you can try calls.' }
  ],
  flash: [
    { q: 'Which auth methods have no expiry and no scopes?', a: 'API key and Basic authentication.' },
    { q: 'How is a bearer token sent?', a: 'In the Authorization header: Authorization: Bearer <token>.' },
    { q: 'OAuth 2.0 roles?', a: 'Resource owner, client, resource server.' },
    { q: 'What is OpenAPI?', a: 'A machine-readable description of an API: endpoints, methods, parameters, auth and bodies.' },
    { q: 'Is base64 encryption?', a: 'No. It is only encoding, so Basic authentication needs HTTPS.' },
    { q: 'Four secret handling rules?', a: 'Never hardcode, rotate tokens, least privilege, sanitise logs.' }
  ],
  glossary: [
    { term: 'API key', def: 'A static string that identifies the caller.' },
    { term: 'Bearer token', def: 'A short-lived token sent as Authorization: Bearer.' },
    { term: 'OAuth 2.0', def: 'A framework for delegated access with scoped tokens.' },
    { term: 'Scope', def: 'A limit on what a token may do.' },
    { term: 'OpenAPI', def: 'A format for describing REST APIs.' },
    { term: 'Swagger UI', def: 'An interactive viewer for OpenAPI documents.' }
  ],
  conceptual: false,
};

Z2H.L['api-resilience'] = {
  id: 'api-resilience',
  hook: "A script that reads one page, retries everything and ignores 429 will fail in production, so build the four habits of a resilient API client.",

  what: [
    "A call that works in a test often fails in production. Data is split across **pages**, servers have short outages, and APIs enforce **rate limits**. A resilient client plans for each of these.",
    "**Pagination** means the server returns a long list in slices. Three styles exist: **page number** (`?page=3&pageSize=50`), **offset and limit** (`?offset=50&limit=50`, like SQL LIMIT and OFFSET), and **cursor or token** (the response gives a `nextCursor` that you send back). Page and offset styles can skip or repeat items if data changes between calls. Cursors are preferred for fast-changing data.",
    "**Retries** repeat a call that failed for a temporary reason. **Backoff** adds waiting time between retries. **Rate limiting** is the server telling you to slow down, using the status **429 Too Many Requests**.",
    "**Graceful degradation** means the script keeps doing useful work when an optional dependency is down, and it is honest about what is missing."
  ],
  why: [
    "An automation job that quietly reads only the first page of devices will miss most of the network. A job that retries on every error will hammer a server that is already struggling. A job that ignores 429 gets blocked.",
    "The exam describes a failing integration and asks which technique fixes it. Each behaviour has clear rules that make the answer clear."
  ],
  how: [
    "For pagination, loop until there is no next link. Follow the API's own next link or cursor instead of building page numbers yourself. Collect each page into one list. Stop when the link is missing.",
    "**Retry only transient errors**: 500, 502, 503, 504 and network failures such as timeouts and connection errors. Try 2 to 5 times. **Never retry 400 or 401**, because the request itself is wrong and will fail again. Only retry **idempotent** writes, otherwise you might create a duplicate.",
    "Use **exponential backoff with jitter**: wait 1, 2, 4, 8 seconds and so on, with a maximum, and add a small random amount. Jitter stops many clients from retrying at the same moment, which is called the **thundering herd** problem.",
    "When you receive **429**, sleep for the time in the **Retry-After** header. Pace yourself using `X-RateLimit-Remaining`. Across many workers, use a token bucket or leaky bucket to share the limit.",
    "For graceful degradation, treat optional dependencies as best effort. Keep the **last-known-good** data from a cache and flag it as stale. Use a **circuit breaker** to stop calling a broken service for a while. Always log what happened and mark partial results as partial.",
    "Always set timeouts. A good default is a short connect timeout and a longer read timeout, for example `timeout=(5, 15)`. A call without a timeout can hang a job forever."
  ],
  tables: [
    { title: 'Pagination styles', head: ['Style', 'Example', 'Weakness'], rows: [
      ['Page number', '?page=3&pageSize=50', 'Items can be skipped or duplicated if data changes between calls'],
      ['Offset and limit', '?offset=50&limit=50', 'Same weakness. Maps to SQL LIMIT and OFFSET'],
      ['Cursor or token', 'nextCursor in the response, then ?cursor=...', 'Best for fast-changing data. Cannot jump to an arbitrary page']
    ] },
    { title: 'Resilience techniques', head: ['Technique', 'Rules'], rows: [
      ['Retry transient errors', 'Retry 500, 502, 503, 504 and network errors. 2 to 5 attempts. Never retry 400 or 401. Only retry idempotent writes'],
      ['Exponential backoff with jitter', 'Delays 1, 2, 4, 8 seconds with a cap and random jitter to avoid the thundering herd'],
      ['Rate limits', '429 means wait for Retry-After. Pace with X-RateLimit-Remaining. Share limits with a token or leaky bucket'],
      ['Graceful degradation', 'Best effort for optional parts, cached last-known-good data flagged stale, circuit breaker, always log and mark partial results']
    ] }
  ],
  analogy: { title: 'Ordering at a busy restaurant counter', text: "Pagination is a menu delivered one page at a time: you keep asking for the next page until the waiter says there are no more. A retry is asking again when the kitchen was briefly busy, but not when you ordered something that is not on the menu. Backoff is waiting a little longer each time instead of shouting every second. A rate limit is the waiter telling you to wait thirty seconds, and you do. Graceful degradation is taking the main course even when the dessert station is closed, and telling the table the dessert is missing." },
  steps: [
    { t: 'Set timeouts', d: 'Always pass a timeout, such as (5, 15), so a stuck call fails instead of hanging.' },
    { t: 'Loop through pages', d: 'Follow next links or cursors until none remain and merge the results.' },
    { t: 'Classify errors', d: 'Retry 5xx and network errors. Fail fast on 400 and 401.' },
    { t: 'Back off', d: 'Wait longer after each failure, add jitter, and cap the wait.' },
    { t: 'Honour 429', d: 'Sleep for Retry-After and slow down your request rate.' },
    { t: 'Degrade gracefully', d: 'Keep useful work going, flag stale or partial data and log every decision.' }
  ],
  cli: [
    { cmd: `next_url = f"{url}?size=50&page=1"
devices = []
while next_url:
    data = requests.get(next_url, headers=h, timeout=(5, 15)).json()["SearchResult"]
    devices.extend(data["resources"])
    next_url = data.get("nextPage", {}).get("href")`, mode: 'Python · pagination loop', explain: 'Keeps following the API next link until it is missing. Never stop after the first page.' },
    { cmd: `import random, time
def backoff(attempt, base=1, cap=30):
    delay = min(cap, base * 2 ** attempt)
    return delay + random.uniform(0, delay / 4)

for attempt in range(4):
    r = requests.get(url, timeout=(5, 15))
    if r.status_code not in (500, 502, 503, 504):
        break
    time.sleep(backoff(attempt))`, mode: 'Python · exponential backoff with jitter', explain: 'Delays grow 1, 2, 4, 8 seconds up to the cap, and jitter spreads clients out. Only 5xx codes are retried.' },
    { cmd: `if r.status_code == 429:
    wait = int(r.headers.get("Retry-After", "30"))
    time.sleep(wait)`, mode: 'Python · rate limit', explain: 'Honours the server request to slow down. The Retry-After header gives the number of seconds to wait.' },
    { cmd: `GET /api/devices?cursor=eyJpZCI6NTB9 HTTP/1.1`, mode: 'HTTP · cursor pagination', explain: 'The cursor value came from nextCursor in the previous response. It marks a place in the data, not a page number.' },
    { cmd: `try:
    extra = requests.get(opt_url, timeout=(2, 5)).json()
except requests.RequestException:
    extra = cache.get("extra")      # last known good
    log.warning("extra data is stale")`, mode: 'Python · graceful degradation', explain: 'An optional lookup fails, so the script uses cached data, flags it as stale in the log, and carries on.' }
  ],
  useCases: [
    { t: 'Inventory export of thousands of devices', d: 'Follow every next link. Cursor pagination is safest if devices are being added during the export.' },
    { t: 'Nightly job against a flaky service', d: 'Retry 503 with backoff and jitter, give up after a few tries and log it.' },
    { t: 'Shared API key across many workers', d: 'Use a token bucket so the team stays under the rate limit.' },
    { t: 'Dashboard with an optional enrichment API', d: 'If the enrichment API is down, show cached values marked as stale.' }
  ],
  mistakes: [
    { t: 'Reading only the first page', d: 'The script looks fine in tests with ten devices and silently misses the rest in production.' },
    { t: 'Retrying 400 or 401', d: 'The request is wrong or unauthorised. Retrying cannot fix that.' },
    { t: 'Retrying non-idempotent writes', d: 'A POST that creates something can create duplicates if retried blindly.' },
    { t: 'Retrying in a tight loop', d: 'Without backoff and jitter, clients overload the server together (thundering herd).' }
  ],
  troubleshooting: [
    { symptom: 'Totals from the API are lower than expected', check: 'Is the code following the next link or cursor until there is none?', fix: 'Loop until the next link is missing. Prefer cursor pagination for changing data.' },
    { symptom: 'The job gets 429 responses and then gets blocked', check: 'Is the request rate too high, and is Retry-After being ignored?', fix: 'Honour Retry-After, slow down and pace with X-RateLimit-Remaining.' },
    { symptom: 'Many workers fail at the same moment after an outage', check: 'Did they all retry on the same schedule?', fix: 'Add jitter to the backoff so they do not retry together.' }
  ],
  exam: [
    "Pagination styles: **page number, offset and limit, cursor or token**. Cursor is preferred for fast-changing data.",
    "Retry **500, 502, 503, 504** and network errors. **2 to 5 attempts.** **Never retry 400 or 401.** Only retry **idempotent** writes.",
    "**Exponential backoff with jitter**: 1, 2, 4, 8 seconds with a cap and random jitter to avoid the **thundering herd**.",
    "**429 Too Many Requests**: sleep for **Retry-After**. Pace with **X-RateLimit-Remaining**. Token or leaky bucket across workers.",
    "**Graceful degradation**: best-effort optional parts, cached last-known-good flagged stale, **circuit breaker**, log and mark partial results.",
    "Follow the API's **own next link** instead of guessing page numbers.",
    "Set a **timeout** such as (5, 15) on every request."
  ],
  quiz: [
    { q: 'Which pagination style is best for data that changes quickly while you read it?', options: ['Page number', 'Offset and limit', 'Cursor or token', 'Random sampling'], answer: 2, why: 'Cursors mark a position in the data, so inserts and deletes between calls do not skip or duplicate items as easily.' },
    { q: 'Which responses should an API client retry?', options: ['400 Bad Request and 401 Unauthorized', '500, 502, 503 and 504 plus network timeouts', 'Only 200', 'Every 4xx code'], answer: 1, why: 'Transient server and network errors are worth retrying. 400 and 401 are client errors that retrying cannot fix.' },
    { q: 'Why is jitter added to exponential backoff?', options: ['To make delays shorter', 'To stop many clients retrying at the same moment', 'To encrypt the request', 'To avoid pagination'], answer: 1, why: 'Random jitter spreads retries out and avoids the thundering herd problem.' },
    { q: 'The API returns 429 with Retry-After: 30. What should the client do?', options: ['Retry immediately', 'Sleep for 30 seconds before the next request', 'Switch to POST', 'Ignore the header'], answer: 1, why: '429 means too many requests. The Retry-After header says how long to wait.' },
    { q: 'A script needs to retry a POST that creates a device. What is the main risk?', options: ['Duplicates if the first attempt actually succeeded', 'The token will expire', 'Pagination will fail', 'JSON will be invalid'], answer: 0, why: 'Only idempotent writes are safe to retry. A non-idempotent POST can create the object twice.' }
  ],
  flash: [
    { q: 'Three pagination styles?', a: 'Page number, offset and limit, cursor or token.' },
    { q: 'Which statuses are worth retrying?', a: '500, 502, 503, 504 and network errors.' },
    { q: 'Which statuses are never retried?', a: '400 and 401 (client errors).' },
    { q: 'What is the thundering herd?', a: 'Many clients retrying at the same moment. Jitter prevents it.' },
    { q: 'What does 429 want you to do?', a: 'Sleep for Retry-After and slow down.' },
    { q: 'What is a circuit breaker?', a: 'A guard that stops calling a failing service for a while.' }
  ],
  glossary: [
    { term: 'Pagination', def: 'Splitting a long result list into pages the client reads one by one.' },
    { term: 'Idempotent', def: 'Safe to repeat: the same call gives the same result.' },
    { term: 'Backoff', def: 'Waiting longer between retries.' },
    { term: 'Jitter', def: 'A small random delay added to backoff.' },
    { term: 'Rate limit', def: 'A cap on the number of requests allowed in a time window.' },
    { term: 'Graceful degradation', def: 'Continuing with reduced function when a dependency fails.' }
  ],
  conceptual: false,
};
