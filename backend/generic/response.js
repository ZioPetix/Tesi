
const Utils = require("./utils");

class Response {

    static Generic( res, msg, ok, data ) {
        if ( ! Utils.isString(msg) ){
            ok = msg;
            msg = "Response"
        }
        if ( ! Utils.isBoolean(ok)  ){
            data = ok;
            ok = false;
        }
        if ( ! (data instanceof Array) )
            if ( data === undefined )
                data = [];
            else
                data = [data];
        
        let payload = {
            message: msg,
            ok: ok,
            data: data,
        }
        res.json(payload);
    }

    static InternalError( res, msg="Internal Server Error", ok=false, ...data ){
        res.status(500)
        this.Generic(res, msg, ok, ...data);
    }

    static Standard( res, msg, ok=false, ...data ){
        res.status(200);
        this.Generic(res, msg, ok, ...data);
    }

    static InvalidField( res, msg="Invalid field", ok=false, ...data ){
        res.status(200);
        this.Generic(res, msg, ok, ...data);
    }

    static InDevelopment( res, msg="In Development", ok=false, ...data ){
        res.status( 404 );
        this.Generic(res, msg, ok, ...data);
    }

    static NotFound( res, msg="Not Found", ok=false, ...data ){
        res.status( 404 );
        this.Generic(res, msg, ok, ...data);
    }

}

module.exports = Response;