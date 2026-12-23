from solana.rpc.api import Client

client = Client("http://127.0.0.1:8899")
resp = client.get_program_accounts(PROGRAM_ID)
token_accounts = client.get_token_accounts_by_owner(OWNER, opts)
supply = client.get_supply()
