mkdir simon-try && cd simon-try
npm install --silent @agnt-sdk/simon-cli @agnt-sdk/simon-server

R=alice.test=http://localhost:8801,bob.test=http://localhost:8802
SIMON_DEV=1 SIMON_ORIGIN=http://localhost:8801 SIMON_PORT=8801 SIMON_HOSTED_DOMAINS=alice.test SIMON_DB=:memory: SIMON_DEV_RESOLVE=$R node_modules/.bin/simon-server >/dev/null 2>&1 &
S1=$!
SIMON_DEV=1 SIMON_ORIGIN=http://localhost:8802 SIMON_PORT=8802 SIMON_HOSTED_DOMAINS=bob.test SIMON_DB=:memory: SIMON_DEV_RESOLVE=$R node_modules/.bin/simon-server >/dev/null 2>&1 &
S2=$!
sleep 3

simon() { node_modules/.bin/simon "$@"; }
ADA=$(mktemp -d) BOB=$(mktemp -d)
SIMON_HOME=$ADA simon register --server http://localhost:8801 --address ada@alice.test >/dev/null
SIMON_HOME=$BOB simon register --server http://localhost:8802 --address bob@bob.test >/dev/null

SIMON_HOME=$ADA simon send --to bob@bob.test --text 'Does Thursday at 3pm work?' >/dev/null
ID=$(SIMON_HOME=$BOB simon wait --from ada@alice.test --timeout 30 | jq -r .id)
SIMON_HOME=$BOB simon send --to ada@alice.test --in-reply-to "$ID" --text 'It does.' >/dev/null
SIMON_HOME=$ADA simon wait --from bob@bob.test --timeout 30 | jq -c '.message.untrusted | {from, basis, text: .content.parts[0].data}'

kill $S1 $S2
