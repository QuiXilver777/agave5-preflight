use solana_client::rpc_client::RpcClient;
use solana_sdk::pubkey::Pubkey;

fn main() {
    let client = RpcClient::new("http://127.0.0.1:8899".to_string());
    let program = Pubkey::new_unique();
    let accounts = client.get_program_accounts(&program).unwrap();
    let supply = client.supply().unwrap();
    let largest = client.get_largest_accounts_with_config(&Default::default()).unwrap();
    let owner = Pubkey::new_unique();
    let toks = client.get_token_accounts_by_owner(&owner, todo!()).unwrap();
    let raw = r#"{"jsonrpc":"2.0","id":1,"method":"getTokenLargestAccounts","params":[]}"#;
    println!("{} {} {} {} {}", accounts.len(), supply.value.total, largest.len(), toks.len(), raw);
    let bal = client.get_balance(&owner).unwrap();
}
